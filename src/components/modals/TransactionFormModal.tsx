import {
  ArrowUpDown,
  Calculator,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  Delete,
  FileText,
  ImagePlus,
  Loader2,
  Mic,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { CATEGORIES } from '../../data/mockFinance';
import { AppIcon } from '../shared/AppIcon';
import type { NewTransactionInput } from '../../hooks/usePrototypeFinance';
import {
  parseNaturalLanguageTransaction,
  scanReceiptImage,
  transcribeAudioAndParse,
} from '../../services/sakuAi';
import type { Transaction, TransactionPrefill, TransactionType, Wallet } from '../../types/finance';
import type { ParsedTransactionDraft } from '../../utils/aiDraftParser';
import {
  appendDigitToExpression,
  appendOperatorToExpression,
  backspaceExpression,
  evaluateExpression,
  formatCalculatorExpression,
  hasCalculatorOperator,
  type CalcOperator,
} from '../../utils/calculator';
import {
  formatFormDatePillLabel,
  getLocalNowDateTimeLocal,
  getLocalTodayDateKey,
} from '../../utils/datePicker';
import { computeCreditCardMetrics } from '../../utils/creditCard';
import { normalizeDateTimeISO } from '../../utils/financeModules';
import { extractClipboardAmountDigits, formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { DatePickerSheet, WalletPickerSheet } from './TransactionPickers';

interface TransactionFormModalProps {
  isOpen: boolean;
  editingTransaction?: Transaction | null;
  initialType?: TransactionType;
  initialPrefill?: TransactionPrefill | null;
  initialAiMode?: 'text' | 'voice' | 'scan' | null;
  wallets: Wallet[];
  defaultWalletId: string;
  onClose: () => void;
  onSubmit: (input: NewTransactionInput) => void;
}

export function TransactionFormModal(props: TransactionFormModalProps) {
  return (
    <AnimatePresence>
      {props.isOpen && (
        <TransactionFormDialog
          key={`${props.editingTransaction?.id ?? 'new'}-${props.initialType ?? 'expense'}-${props.initialPrefill?.title ?? ''}-${props.initialPrefill?.amount ?? 0}-${props.initialPrefill?.toWalletId ?? ''}-${props.defaultWalletId}-${props.initialAiMode ?? 'keypad'}`}
          {...props}
        />
      )}
    </AnimatePresence>
  );
}

function TransactionFormDialog({
  editingTransaction = null,
  initialType = 'expense',
  initialPrefill = null,
  initialAiMode = null,
  wallets,
  defaultWalletId,
  onClose,
  onSubmit,
}: TransactionFormModalProps) {
  const isEditing = Boolean(editingTransaction);
  const resolvedType = editingTransaction?.type ?? initialPrefill?.type ?? initialType;
  const sourceWalletCandidate = editingTransaction?.walletId ?? initialPrefill?.walletId;
  const resolvedWallet =
    sourceWalletCandidate && wallets.some((w) => w.id === sourceWalletCandidate)
      ? sourceWalletCandidate
      : defaultWalletId;
  const toWalletCandidate = editingTransaction?.toWalletId ?? initialPrefill?.toWalletId;
  const resolvedToWallet =
    toWalletCandidate &&
    toWalletCandidate !== resolvedWallet &&
    wallets.some((w) => w.id === toWalletCandidate)
      ? toWalletCandidate
      : wallets.find((w) => w.id !== resolvedWallet)?.id ?? wallets[0]?.id ?? '';

  const initialDigits = editingTransaction
    ? String(Math.round(editingTransaction.amount))
    : initialPrefill?.amount && initialPrefill.amount > 0
      ? String(Math.round(initialPrefill.amount))
      : '';
  const initialNote = editingTransaction?.title ?? initialPrefill?.title ?? '';
  const initialDateLocal = editingTransaction?.dateISO
    ? editingTransaction.dateISO.slice(0, 16)
    : initialPrefill?.dateISO
      ? initialPrefill.dateISO.slice(0, 16)
      : getLocalNowDateTimeLocal();
  const initialCategory =
    editingTransaction?.categoryId ??
    initialPrefill?.categoryId ??
    (resolvedType === 'income' ? 'salary' : 'food');
  const initialIncludeReport = editingTransaction ? editingTransaction.includeInReport : true;

  const [txType, setTxType] = useState<TransactionType>(resolvedType);
  const [amountDigits, setAmountDigits] = useState<string>(initialDigits);
  const [categoryId, setCategoryId] = useState<string>(initialCategory);
  const [walletId, setWalletId] = useState<string>(resolvedWallet);
  const [toWalletId, setToWalletId] = useState<string>(resolvedToWallet);
  const [title, setTitle] = useState<string>(initialNote);
  const [dateTimeLocal, setDateTimeLocal] = useState<string>(initialDateLocal);
  const [calcMode, setCalcMode] = useState<boolean>(false);
  const [detailsOpen, setDetailsOpen] = useState<boolean>(Boolean(editingTransaction && !editingTransaction.includeInReport));
  const [includeInReport, setIncludeInReport] = useState<boolean>(initialIncludeReport);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmDiscard, setConfirmDiscard] = useState<boolean>(false);
  const [confirmUncategorized, setConfirmUncategorized] = useState<boolean>(false);
  const [pendingKeepOpen, setPendingKeepOpen] = useState<boolean>(false);

  const [walletPickerTarget, setWalletPickerTarget] = useState<'source' | 'dest' | null>(null);
  const [datePickerOpen, setDatePickerOpen] = useState<boolean>(false);
  const [isNoteFocused, setIsNoteFocused] = useState<boolean>(false);

  const [activeAiSheet, setActiveAiSheet] = useState<'text' | 'voice' | 'scan' | null>(
    initialAiMode ?? null
  );
  const [aiText, setAiText] = useState<string>('');
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [aiBusyLabel, setAiBusyLabel] = useState<string>('Memproses dengan AI...');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const aiTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const noteInputRef = useRef<HTMLInputElement | null>(null);
  const isComposingNoteRef = useRef<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const discardRecordingRef = useRef<boolean>(false);

  const setNoteValue = (nextValue: string) => {
    setTitle(nextValue);
    if (noteInputRef.current && noteInputRef.current.value !== nextValue) {
      noteInputRef.current.value = nextValue;
    }
  };

  const hasUnsavedContent =
    amountDigits.trim() !== initialDigits ||
    title.trim() !== initialNote.trim() ||
    txType !== resolvedType ||
    categoryId !== initialCategory ||
    walletId !== resolvedWallet ||
    dateTimeLocal !== initialDateLocal ||
    includeInReport !== initialIncludeReport;

  const stopStreamTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    if (activeAiSheet === 'text') {
      const timer = window.setTimeout(() => {
        aiTextareaRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [activeAiSheet]);

  useEffect(() => {
    return () => {
      discardRecordingRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      stopStreamTracks();
    };
  }, []);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  const requestClose = () => {
    if (isRecording) {
      discardRecordingRef.current = true;
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    }
    if (hasUnsavedContent) {
      triggerHaptic('tap');
      setConfirmDiscard(true);
      return;
    }
    handleDismiss();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (walletPickerTarget) {
        triggerHaptic('dismiss');
        setWalletPickerTarget(null);
        return;
      }
      if (datePickerOpen) {
        triggerHaptic('dismiss');
        setDatePickerOpen(false);
        return;
      }
      if (confirmUncategorized) {
        triggerHaptic('dismiss');
        setConfirmUncategorized(false);
        return;
      }
      if (confirmDiscard) {
        triggerHaptic('dismiss');
        setConfirmDiscard(false);
        return;
      }
      if (activeAiSheet) {
        if (isRecording) {
          discardRecordingRef.current = true;
          mediaRecorderRef.current?.stop();
          setIsRecording(false);
        }
        triggerHaptic('dismiss');
        setActiveAiSheet(null);
        setAiError(null);
        return;
      }
      if (hasUnsavedContent) {
        triggerHaptic('tap');
        setConfirmDiscard(true);
        return;
      }
      triggerHaptic('dismiss');
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [walletPickerTarget, datePickerOpen, confirmDiscard, confirmUncategorized, activeAiSheet, isRecording, hasUnsavedContent, onClose]);

  const applyAiDraft = (draft: ParsedTransactionDraft, sourceNote: string) => {
    setErrorMsg('');
    setAiError(null);
    setTxType(draft.type);
    setAmountDigits(String(Math.round(draft.amount)));
    setCategoryId(draft.categoryId);
    setWalletId(draft.walletId);
    if (draft.toWalletId) setToWalletId(draft.toWalletId);
    setNoteValue(draft.title);
    setDateTimeLocal(draft.dateISO.slice(0, 16));
    setAiStatus(sourceNote);
    setActiveAiSheet(null);
    setScanPreviewUrl(null);
  };

  const handlePasteFromClipboard = async () => {
    setErrorMsg('');
    if (!navigator.clipboard?.readText) {
      setErrorMsg('Clipboard tidak tersedia di browser ini');
      return;
    }
    try {
      const clipText = await navigator.clipboard.readText();
      const digits = extractClipboardAmountDigits(clipText);
      if (!digits) {
        setErrorMsg('Tidak ada nominal angka di clipboard');
        return;
      }
      setAmountDigits(digits);
    } catch {
      setErrorMsg('Izin tempel clipboard ditolak');
    }
  };

  const handleParseNaturalText = async (overrideText?: string) => {
    const query = (overrideText ?? aiText).trim();
    if (!query || aiBusy) return;
    setAiError(null);
    setAiStatus(null);
    setAiBusy(true);
    setAiBusyLabel('Membaca kalimat transaksi...');
    try {
      const draft = await parseNaturalLanguageTransaction({
        text: query,
        wallets,
        todayISO: `${dateTimeLocal}:00`,
      });
      applyAiDraft(draft, `${draft.title} · ${formatIDR(draft.amount)}`);
      setAiText('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal membaca kalimat.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleReceiptPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || aiBusy) return;
    setActiveAiSheet('scan');
    setAiError(null);
    setAiStatus(null);
    const preview = URL.createObjectURL(file);
    setScanPreviewUrl(preview);
    setAiBusy(true);
    setAiBusyLabel('Membaca detail struk...');
    try {
      const draft = await scanReceiptImage({
        file,
        wallets,
        todayISO: `${dateTimeLocal}:00`,
      });
      applyAiDraft(draft, `Struk: ${draft.title} · ${formatIDR(draft.amount)}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal memindai foto struk.');
    } finally {
      URL.revokeObjectURL(preview);
      setScanPreviewUrl(null);
      setAiBusy(false);
    }
  };

  const startVoiceRecording = async () => {
    setAiError(null);
    setActiveAiSheet('voice');
    if (isRecording) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      setAiError('Perangkat ini belum mendukung perekaman suara.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      discardRecordingRef.current = false;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stopStreamTracks();
        if (discardRecordingRef.current) {
          discardRecordingRef.current = false;
          return;
        }
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 400) {
          setAiError('Rekaman terlalu singkat. Ucapkan agak lebih panjang.');
          return;
        }

        setAiBusy(true);
        setAiBusyLabel('Mengubah suara menjadi transaksi...');
        try {
          const { transcript, draft } = await transcribeAudioAndParse({
            audioBlob: blob,
            wallets,
            mode: 'transaction',
            todayISO: `${dateTimeLocal}:00`,
          });
          if (draft) {
            applyAiDraft(draft, `Suara: "${transcript}"`);
          }
        } catch (err) {
          setAiError(err instanceof Error ? err.message : 'Gagal mengenali suara.');
        } finally {
          setAiBusy(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setAiError('Izin mikrofon diperlukan untuk mencatat dengan suara.');
    }
  };

  const handleFinishVoiceRecording = () => {
    if (!isRecording || !mediaRecorderRef.current) return;
    discardRecordingRef.current = false;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
  };

  const handleCancelVoiceRecording = () => {
    if (isRecording && mediaRecorderRef.current) {
      discardRecordingRef.current = true;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    setAiError(null);
    setActiveAiSheet(null);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const isExpression = hasCalculatorOperator(amountDigits);
  const evaluation = evaluateExpression(amountDigits);
  const numericAmount = evaluation.ok ? Math.max(0, evaluation.value) : 0;
  const formattedExpression = formatCalculatorExpression(amountDigits);

  const availableCategories = CATEGORIES.filter((c) =>
    txType === 'income' ? c.type === 'income' : c.type === 'expense'
  );

  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];
  const selectedToWallet = wallets.find((w) => w.id === toWalletId) ?? wallets[0];

  const handleDigit = (digit: string) => {
    setErrorMsg('');
    setAmountDigits((prev) => appendDigitToExpression(prev, digit));
  };

  const handleOperator = (op: CalcOperator) => {
    setErrorMsg('');
    setAmountDigits((prev) => appendOperatorToExpression(prev, op));
  };

  const handleEvaluate = () => {
    setErrorMsg('');
    if (!amountDigits) return;
    const res = evaluateExpression(amountDigits);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Perhitungan tidak valid');
      return;
    }
    setAmountDigits(res.value > 0 ? String(res.value) : '');
    if (res.value < 0) {
      setErrorMsg('Hasil harus lebih dari Rp 0');
    }
  };

  const handleToggleCalcMode = () => {
    triggerHaptic('toggle');
    setErrorMsg('');
    setCalcMode((prev) => {
      const next = !prev;
      if (!next && hasCalculatorOperator(amountDigits)) {
        const res = evaluateExpression(amountDigits);
        if (res.ok && res.value > 0) {
          setAmountDigits(String(res.value));
        } else {
          setAmountDigits(amountDigits.replace(/[^0-9].*$/, ''));
        }
      }
      return next;
    });
  };

  const handleBackspace = () => {
    setErrorMsg('');
    setAmountDigits((prev) => backspaceExpression(prev));
  };

  const handleSwapWallets = () => {
    setWalletId(toWalletId);
    setToWalletId(walletId);
  };

  const commitSubmit = (keepOpen: boolean) => {
    const finalTitle = noteInputRef.current?.value ?? title;
    onSubmit({
      type: txType,
      amount: evaluation.value,
      title: finalTitle,
      categoryId,
      walletId,
      toWalletId: txType === 'transfer' ? toWalletId : undefined,
      dateISO: normalizeDateTimeISO(dateTimeLocal),
      includeInReport,
    });

    if (keepOpen) {
      setAmountDigits('');
      setNoteValue('');
      setErrorMsg('');
      setAiStatus(`Tersimpan · ${formatIDR(evaluation.value)}`);
    } else {
      onClose();
    }
  };

  const validateAndSubmit = (keepOpen: boolean) => {
    if (!evaluation.ok) {
      triggerHaptic('warning');
      setErrorMsg(evaluation.error ?? 'Perhitungan tidak valid');
      return;
    }
    if (evaluation.value <= 0) {
      triggerHaptic('warning');
      setErrorMsg('Masukkan nominal lebih dari Rp 0');
      return;
    }
    if (txType === 'transfer' && walletId === toWalletId) {
      triggerHaptic('warning');
      setErrorMsg('Pilih dompet tujuan yang berbeda');
      return;
    }
    if (txType !== 'transfer' && categoryId === 'uncategorized') {
      triggerHaptic('tap');
      setPendingKeepOpen(keepOpen);
      setConfirmUncategorized(true);
      return;
    }
    commitSubmit(keepOpen);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#14170F]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catat-title"
      data-testid="tx-fullscreen-modal"
    >
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleReceiptPick}
        className="hidden"
        data-testid="tx-receipt-camera-input"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleReceiptPick}
        className="hidden"
        data-testid="tx-receipt-file-input"
      />

      {/* Full-screen modal sheet sliding up smoothly from the bottom */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 34, stiffness: 360 }}
        className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#14170F] text-white"
      >
        {/* Subtle top olive ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(var(--saku-accent-rgb),0.18),transparent_70%)]"
        />

        <div className="relative z-10 mx-auto flex h-full w-full max-w-lg flex-col overflow-hidden pt-safe">
          {/* Header */}
          <div className="relative flex items-center justify-between px-5 pt-3 pb-3 shrink-0">
            <button
              type="button"
              onClick={requestClose}
              aria-label="Tutup layar catat transaksi"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/15"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <h2
              id="catat-title"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[17px] font-bold tracking-tight"
            >
              {isEditing ? 'Ubah transaksi' : 'Catat transaksi'}
            </h2>

            <button
              type="button"
              onClick={() => {
                if (activeAiSheet) {
                  if (isRecording) {
                    handleCancelVoiceRecording();
                  } else {
                    setAiError(null);
                    setActiveAiSheet(null);
                  }
                } else {
                  setAiError(null);
                  setActiveAiSheet('text');
                }
              }}
              aria-label={activeAiSheet ? 'Kembali ke keypad' : 'Catat dengan AI'}
              aria-pressed={Boolean(activeAiSheet)}
              data-testid="tx-ai-open-btn"
              className={`flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-extrabold transition-colors active:scale-95 ${
                activeAiSheet
                  ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                  : 'bg-saku-lime/15 text-saku-lime ring-1 ring-saku-lime/30 hover:bg-saku-lime/25'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 stroke-[2.2]" />
              <span>AI</span>
            </button>
          </div>

          {/* Background Transaction Fields (subtly blurred & dimmed when AI input mode is focused) */}
          <div className="relative flex flex-1 flex-col overflow-hidden">
            <div
              data-testid="tx-form-fields-area"
              data-ai-blurred={activeAiSheet ? 'true' : 'false'}
              className={`flex flex-1 flex-col overflow-hidden transition-all duration-200 ${
                activeAiSheet
                  ? 'blur-[3px] opacity-40 scale-[0.985] pointer-events-none select-none'
                  : ''
              }`}
            >
              {/* Type Switcher (White active pill matching 084553) */}
              <div className="px-5 shrink-0">
                <div className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.07] p-1">
                  {(
                    [
                      { id: 'expense', label: 'Keluar' },
                      { id: 'income', label: 'Masuk' },
                      { id: 'transfer', label: 'Transfer' },
                    ] as const
                  ).map((tab) => {
                    const active = txType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          if (txType !== tab.id) triggerHaptic('tap');
                          setTxType(tab.id);
                          setErrorMsg('');
                          if (tab.id === 'income') setCategoryId('salary');
                          if (tab.id === 'expense') setCategoryId('food');
                        }}
                        className={`h-9 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-[#0E1109] shadow-xs'
                            : 'text-[#9EA496] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Generous, balanced middle workspace */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 py-3">
                <div className="flex min-h-full flex-col justify-between">
                {/* Status Chip */}
                {aiStatus && (
                  <div className="flex justify-center pt-1">
                    <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-saku-lime/30 bg-saku-lime/10 px-3 py-1 text-[11px] font-semibold text-saku-lime">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{aiStatus}</span>
                      <button
                        type="button"
                        onClick={() => setAiStatus(null)}
                        aria-label="Hapus info"
                        className="shrink-0 text-white/70 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Proportional Hero Amount Section */}
                <div className="my-auto py-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xs font-medium text-[#8D9386]">
                      {calcMode ? 'Kalkulator' : 'Jumlah'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handlePasteFromClipboard()}
                      data-testid="tx-paste-amount-btn"
                      className="inline-flex h-7 items-center gap-1 rounded-full bg-white/[0.08] px-2.5 text-[11px] font-semibold text-[#C9CFC1] transition-colors hover:bg-white/[0.14] hover:text-white"
                    >
                      <ClipboardPaste className="h-3 w-3" />
                      <span>Tempel</span>
                    </button>
                  </div>

                  {isExpression && (
                    <p
                      data-testid="tx-calc-expression"
                      className="mt-1 truncate text-xs font-semibold text-saku-lime tabular-nums"
                    >
                      {formattedExpression}
                    </p>
                  )}

                  <div className="mt-1.5 flex items-center justify-center gap-1">
                    <span
                      data-testid="tx-amount-display"
                      className={`font-display text-[40px] sm:text-[46px] leading-none font-extrabold tracking-tight tabular-nums ${
                        numericAmount > 0 ? 'text-white' : 'text-[#5A6053]'
                      }`}
                    >
                      {formatIDR(numericAmount)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-9 w-[2.5px] rounded-full bg-saku-lime"
                    />
                  </div>

                  {errorMsg && (
                    <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#3A1919] px-3 py-1 text-[11px] font-semibold text-[#FCA5A5]">
                      <span role="alert" className="truncate">
                        {errorMsg}
                      </span>
                      <button
                        type="button"
                        onClick={() => setErrorMsg('')}
                        aria-label="Tutup pesan"
                        className="shrink-0 text-white/70 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Category + Pickers + Note + Detail/Save&More */}
                <div className="space-y-3">
                  {/* Category Chips (for expense & income; tap selected chip again to toggle off) */}
                  {txType !== 'transfer' && (
                    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-0.5">
                      {availableCategories.map((cat) => {
                        const active = categoryId === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              setCategoryId((prev) => (prev === cat.id ? 'uncategorized' : cat.id))
                            }
                            className={`flex h-9.5 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-white text-[#0E1109] shadow-xs'
                                : 'bg-white/[0.08] text-white/85 hover:bg-white/[0.14]'
                            }`}
                          >
                            <AppIcon icon={cat.emoji} className="h-3.5 w-3.5 shrink-0" />
                            <span>{cat.label}</span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        data-testid="tx-cat-uncategorized"
                        onClick={() => setCategoryId('uncategorized')}
                        className={`flex h-9.5 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          categoryId === 'uncategorized'
                            ? 'bg-saku-lime text-[#0E1109] shadow-xs'
                            : 'border border-dashed border-white/20 bg-white/[0.04] text-white/70 hover:bg-white/[0.1]'
                        }`}
                      >
                        <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Tanpa kategori</span>
                      </button>
                    </div>
                  )}

                  {/* Centered Pill Triggers: Wallet Picker & Date Picker */}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {txType !== 'transfer' ? (
                      <button
                        type="button"
                        onClick={() => setWalletPickerTarget('source')}
                        data-testid="tx-wallet-picker-trigger"
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-4 text-xs font-semibold text-white transition-colors hover:bg-white/[0.14]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: selectedWallet?.accentColor ?? '#22C55E' }}
                        />
                        <span>{selectedWallet?.shortName ?? 'Dompet'}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#9EA496]" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setWalletPickerTarget('source')}
                          data-testid="tx-from-wallet-trigger"
                          className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/[0.14]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: selectedWallet?.accentColor ?? '#22C55E' }}
                          />
                          <span>{selectedWallet?.shortName ?? 'Dari'}</span>
                          <ChevronDown className="h-3.5 w-3.5 text-[#9EA496]" />
                        </button>

                        <button
                          type="button"
                          onClick={handleSwapWallets}
                          aria-label="Tukar dompet asal dan tujuan"
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)] transition-transform active:scale-95"
                        >
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setWalletPickerTarget('dest')}
                          data-testid="tx-to-wallet-trigger"
                          className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/[0.14]"
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: selectedToWallet?.accentColor ?? '#0EA5E9' }}
                          />
                          <span>{selectedToWallet?.shortName ?? 'Ke'}</span>
                          <ChevronDown className="h-3.5 w-3.5 text-[#9EA496]" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setDatePickerOpen(true)}
                      data-testid="tx-date-picker-trigger"
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.08] px-4 text-xs font-semibold text-white transition-colors hover:bg-white/[0.14]"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#9EA496]" />
                      <span className="tabular-nums">
                        {formatFormDatePillLabel(dateTimeLocal, getLocalTodayDateKey())}
                      </span>
                    </button>
                  </div>

                  {txType === 'expense' && selectedWallet?.type === 'credit' && (() => {
                    const cc = computeCreditCardMetrics(selectedWallet);
                    const willExceed =
                      cc.creditLimit > 0 && numericAmount > cc.availableLimit;
                    return (
                      <div
                        data-testid="tx-credit-limit-hint"
                        className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-[11px] font-semibold ${
                          willExceed
                            ? 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/35'
                            : 'bg-white/[0.06] text-white/80'
                        }`}
                      >
                        <span className="truncate">
                          {willExceed
                            ? `Melebihi sisa limit kartu sebesar ${formatIDR(numericAmount - cc.availableLimit)}`
                            : cc.creditLimit > 0
                              ? `Kartu kredit · Sisa limit ${formatIDR(cc.availableLimit)}`
                              : `Kartu kredit · Tagihan berjalan ${formatIDR(cc.usedAmount)}`}
                        </span>
                        <span className="shrink-0 tabular-nums text-white/65">
                          Tempo tgl {cc.dueDay}
                        </span>
                      </div>
                    );
                  })()}

                  {txType === 'transfer' && selectedToWallet?.type === 'credit' && (
                    <div
                      data-testid="tx-credit-payment-helper"
                      className="flex items-center justify-between gap-2 rounded-2xl bg-saku-lime/12 px-3.5 py-2 text-[11px] font-semibold text-saku-lime ring-1 ring-saku-lime/25"
                    >
                      <span className="truncate tabular-nums">
                        Bayar tagihan {selectedToWallet.shortName} ·{' '}
                        {formatIDR(Math.max(0, selectedToWallet.balance))}
                      </span>
                      {selectedToWallet.balance > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('tap');
                            setAmountDigits(String(Math.round(selectedToWallet.balance)));
                            setErrorMsg('');
                          }}
                          className="shrink-0 rounded-full bg-saku-lime px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--saku-accent-fg)]"
                        >
                          Isi penuh
                        </button>
                      )}
                    </div>
                  )}

                  {/* Clean Note Input (uncontrolled + composition-safe to prevent Android IME / Gboard cursor reversal) */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <label htmlFor="tx-title-input" className="sr-only">
                        Catatan atau judul transaksi
                      </label>
                      <FileText className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F7568]" />
                      <input
                        ref={noteInputRef}
                        id="tx-title-input"
                        type="text"
                        dir="ltr"
                        inputMode="text"
                        autoComplete="off"
                        enterKeyHint="done"
                        defaultValue={initialNote}
                        onFocus={() => setIsNoteFocused(true)}
                        onBlur={(e) => {
                          setIsNoteFocused(false);
                          setTitle(e.currentTarget.value);
                        }}
                        onCompositionStart={() => {
                          isComposingNoteRef.current = true;
                        }}
                        onCompositionEnd={(e) => {
                          isComposingNoteRef.current = false;
                          setTitle(e.currentTarget.value);
                        }}
                        onChange={(e) => {
                          if (!isComposingNoteRef.current) {
                            setTitle(e.currentTarget.value);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            noteInputRef.current?.blur();
                          }
                        }}
                        placeholder="Catatan (opsional)"
                        className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.05] pl-11 pr-4 text-left text-sm text-white placeholder:text-[#6F7568] focus:border-saku-lime focus:outline-none [unicode-bidi:isolate]"
                      />
                    </div>

                    {isNoteFocused && (
                      <button
                        type="button"
                        data-testid="tx-note-done-btn"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => noteInputRef.current?.blur()}
                        className="h-12 shrink-0 rounded-2xl bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform active:scale-95"
                      >
                        Selesai
                      </button>
                    )}
                  </div>

                  {/* Detail lain & Simpan & lagi row matching 084553 */}
                  <div className="flex items-center justify-between pt-0.5">
                    <button
                      type="button"
                      onClick={() => setDetailsOpen((v) => !v)}
                      aria-expanded={detailsOpen}
                      className="inline-flex h-9 items-center gap-1.5 px-1 text-xs font-semibold text-[#9EA496] hover:text-white"
                    >
                      <span>Detail lain</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          detailsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => validateAndSubmit(true)}
                        data-testid="tx-save-and-more-btn"
                        className="h-9.5 rounded-full bg-white/[0.09] px-4 text-xs font-bold text-white transition-colors hover:bg-white/[0.16] active:scale-95"
                      >
                        Simpan &amp; lagi
                      </button>
                    )}
                  </div>

                  {detailsOpen && (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-[#C9CFC1]">
                        Hitung dalam laporan bulanan
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={includeInReport}
                        onClick={() => setIncludeInReport((v) => !v)}
                        className={`relative h-6 w-11 rounded-full transition-colors ${
                          includeInReport ? 'bg-saku-lime' : 'bg-white/20'
                        }`}
                      >
                        <span
                          className={`block h-4.5 w-4.5 rounded-full bg-[#0E1109] transition-transform ${
                            includeInReport ? 'translate-x-5.5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  )}
                </div>
                </div>
              </div>
            </div>

            {activeAiSheet && (
              <button
                type="button"
                onClick={() => {
                  if (isRecording) {
                    handleCancelVoiceRecording();
                  } else {
                    setAiError(null);
                    setActiveAiSheet(null);
                  }
                }}
                aria-label="Kembali ke input manual"
                data-testid="tx-ai-blur-backdrop"
                className="absolute inset-0 z-10 bg-[#0E1109]/35 backdrop-blur-[1px]"
              />
            )}
          </div>

          {/* Bottom Panel: Either Dedicated AI/Voice/Scan Drawer OR Clean White Keypad */}
          {activeAiSheet ? (
            <div
              data-testid="tx-ai-bottom-panel"
              className="relative z-20 shrink-0 rounded-t-[28px] border-t border-saku-lime/25 bg-[#1B2014] px-5 pt-4 pb-safe text-white shadow-[0_-14px_40px_rgba(0,0,0,0.6)]"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-1">
                  {(
                    [
                      { id: 'text', label: 'Tulis', Icon: Sparkles },
                      { id: 'voice', label: 'Suara', Icon: Mic },
                      { id: 'scan', label: 'Struk', Icon: Camera },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = activeAiSheet === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`tx-ai-tab-${id}`}
                        onClick={() => {
                          if (id === 'voice') {
                            void startVoiceRecording();
                          } else {
                            if (isRecording) {
                              discardRecordingRef.current = true;
                              mediaRecorderRef.current?.stop();
                              setIsRecording(false);
                            }
                            setAiError(null);
                            setActiveAiSheet(id);
                          }
                        }}
                        className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                            : 'text-[#9EA496] hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (isRecording) {
                      handleCancelVoiceRecording();
                    } else {
                      setAiError(null);
                      setActiveAiSheet(null);
                    }
                  }}
                  aria-label="Kembali ke keypad"
                  data-testid="tx-ai-close-btn"
                  className="flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/15"
                >
                  <Calculator className="h-3.5 w-3.5 text-saku-lime" />
                  <span>Keypad</span>
                </button>
              </div>

              {aiError && (
                <div
                  role="alert"
                  className="mb-3 flex items-start justify-between gap-2 rounded-2xl border border-[#F26D6D]/30 bg-[#331717] px-3.5 py-2.5 text-xs text-[#FCA5A5]"
                >
                  <span className="leading-relaxed">{aiError}</span>
                  <button
                    type="button"
                    onClick={() => setAiError(null)}
                    aria-label="Tutup peringatan"
                    className="shrink-0 text-white/70 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {activeAiSheet === 'text' && (
                <div className="space-y-3 pb-3">
                  <div className="rounded-2xl border border-white/12 bg-[#12160D] p-3 focus-within:border-saku-lime">
                    <textarea
                      ref={aiTextareaRef}
                      rows={2}
                      value={aiText}
                      onChange={(e) => setAiText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleParseNaturalText();
                        }
                      }}
                      data-testid="tx-ai-text-input"
                      placeholder="Ceritakan transaksimu, mis. hari ini makan siang 23rb di warteg pakai BCA"
                      className="w-full resize-none bg-transparent text-sm text-white placeholder:text-[#6F7568] focus:outline-none"
                    />
                  </div>

                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                    {[
                      'Makan siang 23rb di warteg',
                      'Ngopi 28rb pakai GoPay',
                      'Bensin 50rb dari BCA',
                    ].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => setAiText(sample)}
                        className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-[#C9CFC1] hover:bg-white/[0.1] hover:text-white"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={aiBusy || !aiText.trim()}
                    onClick={() => void handleParseNaturalText()}
                    data-testid="tx-ai-text-submit"
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.98] disabled:opacity-50"
                  >
                    {aiBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{aiBusyLabel}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Isi Otomatis</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {activeAiSheet === 'voice' && (
                <div className="flex flex-col items-center py-3 pb-3 text-center">
                  {aiBusy ? (
                    <div className="flex flex-col items-center gap-3 py-6">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-saku-lime/15 text-saku-lime">
                        <Loader2 className="h-7 w-7 animate-spin" />
                      </div>
                      <p className="text-sm font-semibold text-white">{aiBusyLabel}</p>
                      <p className="text-xs text-[#9EA496]">
                        Sebentar ya, AI sedang menyiapkan angka &amp; kategorinya.
                      </p>
                    </div>
                  ) : isRecording ? (
                    <>
                      <div className="relative flex h-20 w-20 items-center justify-center">
                        <span className="absolute inset-0 animate-ping rounded-full bg-saku-lime/20" />
                        <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)] shadow-lg">
                          <Mic className="h-7 w-7" />
                        </span>
                      </div>
                      <p className="mt-3 text-base font-extrabold tabular-nums text-saku-lime">
                        {formatTimer(recordSeconds)}
                      </p>
                      <p className="mt-1 text-xs text-[#A4AA9C]">
                        Ucapkan transaksi, mis. &ldquo;beli kopi 25 ribu pakai GoPay&rdquo;
                      </p>

                      <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={handleCancelVoiceRecording}
                          className="h-11 rounded-full bg-white/10 text-sm font-bold text-white hover:bg-white/15"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={handleFinishVoiceRecording}
                          data-testid="tx-voice-finish-btn"
                          className="h-11 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
                        >
                          Selesai &amp; Proses
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="w-full space-y-3 py-2">
                      <p className="text-xs text-[#A4AA9C]">
                        Tekan tombol di bawah untuk mulai merekam suara transaksimu.
                      </p>
                      <button
                        type="button"
                        onClick={() => void startVoiceRecording()}
                        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)]"
                      >
                        <Mic className="h-4 w-4" />
                        <span>Mulai Rekam Suara</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeAiSheet === 'scan' && (
                <div className="space-y-3 pb-3">
                  {aiBusy ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-[#12160D] p-3">
                      {scanPreviewUrl && (
                        <img
                          src={scanPreviewUrl}
                          alt="Pratinjau struk"
                          className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-white/10"
                        />
                      )}
                      <div className="flex items-center gap-2.5 text-sm font-semibold text-saku-lime">
                        <Loader2 className="h-4.5 w-4.5 animate-spin shrink-0" />
                        <span>{aiBusyLabel}</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-[#9EA496]">
                        Foto struk belanja atau pilih gambar bukti bayar untuk mengisi form otomatis.
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => cameraInputRef.current?.click()}
                          data-testid="tx-scan-camera-btn"
                          className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-saku-lime/30 bg-[#12160D] py-5 text-white transition-colors hover:bg-white/[0.08]"
                        >
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)]">
                            <Camera className="h-5 w-5" />
                          </span>
                          <span className="text-xs font-bold">Ambil Foto</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => galleryInputRef.current?.click()}
                          data-testid="tx-scan-gallery-btn"
                          className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#12160D] py-5 text-white transition-colors hover:bg-white/[0.08]"
                        >
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white">
                            <ImagePlus className="h-5 w-5" />
                          </span>
                          <span className="text-xs font-bold">Pilih Galeri</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : !isNoteFocused ? (
            /* Crisp Light Calculator Keypad matching 084553 */
            <div className="shrink-0 rounded-t-[28px] bg-[#F4F5F2] px-4 pt-3.5 pb-safe text-neutral-900">
              <AnimatePresence initial={false}>
                {calcMode && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginBottom: 10 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div
                      data-testid="calc-operator-bar"
                      className="grid grid-cols-6 gap-2"
                    >
                      {(
                        [
                          { op: '+', symbol: '+', label: 'Tambah' },
                          { op: '-', symbol: '−', label: 'Kurang' },
                          { op: '*', symbol: '×', label: 'Kali' },
                          { op: '/', symbol: '÷', label: 'Bagi' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.op}
                          type="button"
                          onClick={() => handleOperator(item.op)}
                          aria-label={item.label}
                          className="h-11 rounded-2xl bg-white text-lg font-extrabold text-neutral-900 shadow-2xs transition-transform active:scale-95 hover:bg-neutral-50"
                        >
                          {item.symbol}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          setAmountDigits('');
                        }}
                        aria-label="Kosongkan hitungan"
                        className="h-11 rounded-2xl bg-neutral-200/90 text-sm font-bold text-neutral-700 transition-transform active:scale-95 hover:bg-neutral-200"
                      >
                        C
                      </button>
                      <button
                        type="button"
                        onClick={handleEvaluate}
                        aria-label="Hitung hasil"
                        className="h-11 rounded-2xl bg-[#14170F] text-lg font-extrabold text-saku-lime shadow-2xs transition-transform active:scale-95 hover:bg-neutral-800"
                      >
                        =
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid grid-cols-4 gap-2.5 pb-1">
                {['1', '2', '3'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    className="h-[52px] rounded-2xl bg-white text-xl font-bold text-neutral-900 shadow-2xs transition-transform active:scale-95 hover:bg-neutral-50"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleBackspace}
                  aria-label="Hapus digit"
                  className="flex h-[52px] items-center justify-center rounded-2xl bg-neutral-200/80 text-neutral-700 transition-transform active:scale-95 hover:bg-neutral-200"
                >
                  <Delete className="h-5 w-5" />
                </button>

                {['4', '5', '6'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    className="h-[52px] rounded-2xl bg-white text-xl font-bold text-neutral-900 shadow-2xs transition-transform active:scale-95 hover:bg-neutral-50"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  data-testid="calc-mode-switch"
                  aria-pressed={calcMode}
                  onClick={handleToggleCalcMode}
                  aria-label={calcMode ? 'Matikan mode kalkulator' : 'Aktifkan mode kalkulator'}
                  className={`flex h-[52px] items-center justify-center rounded-2xl text-sm font-bold transition-all active:scale-95 ${
                    calcMode
                      ? 'bg-[#14170F] text-saku-lime ring-2 ring-saku-lime shadow-xs'
                      : 'bg-neutral-200/80 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {calcMode ? <Calculator className="h-5 w-5" /> : <span className="text-base font-semibold">÷ ×</span>}
                </button>

                {['7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    className="h-[52px] rounded-2xl bg-white text-xl font-bold text-neutral-900 shadow-2xs transition-transform active:scale-95 hover:bg-neutral-50"
                  >
                    {d}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => validateAndSubmit(false)}
                  data-testid="tx-save-btn"
                  className="row-span-2 flex items-center justify-center rounded-2xl bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform active:scale-95 hover:bg-saku-lime-hover"
                >
                  Simpan
                </button>

                <button
                  type="button"
                  onClick={() => handleDigit('00')}
                  className="h-[52px] rounded-2xl bg-white text-base font-bold text-neutral-900 shadow-2xs transition-transform active:scale-95 hover:bg-neutral-50"
                >
                  00
                </button>
                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  className="h-[52px] rounded-2xl bg-white text-xl font-bold text-neutral-900 shadow-2xs transition-transform active:scale-95 hover:bg-neutral-50"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => handleDigit('000')}
                  className="h-[52px] rounded-2xl bg-white text-sm font-bold text-neutral-800 shadow-2xs transition-transform active:scale-95 hover:bg-neutral-50"
                >
                  000
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </motion.div>

      {/* Wallet Picker Sheet ("Bayar dari" / "Terima ke") */}
      <WalletPickerSheet
        isOpen={walletPickerTarget !== null}
        title={
          walletPickerTarget === 'dest'
            ? 'Transfer ke'
            : txType === 'income'
              ? 'Terima ke'
              : txType === 'transfer'
                ? 'Dari dompet'
                : 'Bayar dari'
        }
        wallets={wallets}
        selectedWalletId={walletPickerTarget === 'dest' ? toWalletId : walletId}
        disabledWalletId={
          txType === 'transfer'
            ? walletPickerTarget === 'dest'
              ? walletId
              : toWalletId
            : undefined
        }
        onSelect={(pickedId) => {
          if (walletPickerTarget === 'dest') {
            setToWalletId(pickedId);
          } else {
            setWalletId(pickedId);
          }
        }}
        onClose={() => setWalletPickerTarget(null)}
      />

      {/* Date & Time Picker Sheet ("Pilih Tanggal") */}
      <DatePickerSheet
        isOpen={datePickerOpen}
        value={dateTimeLocal}
        onConfirm={(nextDateTime) => setDateTimeLocal(nextDateTime)}
        onClose={() => setDatePickerOpen(false)}
      />

      {/* Discard unsaved entry confirmation bottom sheet */}
      <AnimatePresence>
        {confirmDiscard && (
          <div
            className="fixed inset-0 z-40 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="discard-confirm-title"
            data-testid="discard-confirm-sheet"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDiscard(false)}
              className="fixed inset-0 bg-black/60"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 380 }}
              className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white text-neutral-900 shadow-2xl"
            >
              <div className="shrink-0 px-5 pt-3 pb-2">
                <div className="mb-3 flex justify-center sm:hidden">
                  <div className="h-1 w-9 rounded-full bg-neutral-200" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <h3
                    id="discard-confirm-title"
                    className="text-lg font-extrabold tracking-tight text-neutral-900"
                  >
                    Buang catatan ini?
                  </h3>
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    aria-label="Tutup konfirmasi"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 hover:bg-neutral-200"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-safe sm:pb-5">
                <p className="text-sm leading-relaxed text-neutral-500">
                  Isian yang belum disimpan akan hilang.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 pb-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    data-testid="discard-continue-btn"
                    className="h-12 rounded-full bg-[#F2F3F0] text-sm font-extrabold text-neutral-900 transition-transform active:scale-[0.98] hover:bg-neutral-200/80"
                  >
                    Lanjut mencatat
                  </button>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    data-testid="discard-confirm-btn"
                    className="h-12 rounded-full bg-[#C62828] text-sm font-extrabold text-white transition-transform active:scale-[0.98] hover:bg-[#B71C1C]"
                  >
                    Buang
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Uncategorized confirmation bottom sheet */}
      <AnimatePresence>
        {confirmUncategorized && (
          <div
            className="fixed inset-0 z-40 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="uncategorized-confirm-title"
            data-testid="uncategorized-confirm-sheet"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmUncategorized(false)}
              className="fixed inset-0 bg-black/60"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 380 }}
              className="relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white text-neutral-900 shadow-2xl"
            >
              <div className="shrink-0 px-5 pt-3 pb-2">
                <div className="mb-3 flex justify-center sm:hidden">
                  <div className="h-1 w-9 rounded-full bg-neutral-200" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <h3
                    id="uncategorized-confirm-title"
                    className="text-lg font-extrabold tracking-tight text-neutral-900"
                  >
                    Simpan tanpa kategori?
                  </h3>
                  <button
                    type="button"
                    onClick={() => setConfirmUncategorized(false)}
                    aria-label="Tutup konfirmasi kategori"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 hover:bg-neutral-200"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-safe sm:pb-5">
                <p className="text-sm leading-relaxed text-neutral-500">
                  Transaksi ini akan muncul sebagai &lsquo;Tanpa kategori&rsquo; dan tidak dihitung di
                  anggaran kategori.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 pb-2">
                  <button
                    type="button"
                    onClick={() => setConfirmUncategorized(false)}
                    data-testid="tx-choose-category-btn"
                    className="h-12 rounded-full bg-[#F2F3F0] text-sm font-extrabold text-neutral-900 transition-transform active:scale-[0.98] hover:bg-neutral-200/80"
                  >
                    Pilih kategori
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmUncategorized(false);
                      commitSubmit(pendingKeepOpen);
                    }}
                    data-testid="tx-confirm-uncategorized-save"
                    className="h-12 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.98] hover:bg-saku-lime-hover"
                  >
                    Simpan saja
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
