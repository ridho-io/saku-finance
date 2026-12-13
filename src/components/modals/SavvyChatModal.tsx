import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Clock,
  History,
  Mic,
  Paperclip,
  PieChart,
  Receipt,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { NewTransactionInput } from '../../hooks/usePrototypeFinance';
import {
  compressReceiptImage,
  sendSavvyChatMessage,
  transcribeAudioAndParse,
} from '../../services/sakuAi';
import { AppIcon } from '../shared/AppIcon';
import type { Wallet } from '../../types/finance';
import { KiraMessageContent } from './KiraMessageContent';
import type {
  AppNavigationAction,
  ParsedTransactionDraft,
  SakuAiContextPayload,
} from '../../utils/aiDraftParser';
import { getLocalMonthName } from '../../utils/datePicker';
import { formatDateTimeLabel, formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imagePreviewUrl?: string;
  drafts?: ParsedTransactionDraft[];
  navigationActions?: AppNavigationAction[];
  savedDraftIds?: string[];
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

interface SavvyChatModalProps {
  isOpen: boolean;
  initialPrompt?: string | null;
  userName: string;
  wallets: Wallet[];
  appContext: SakuAiContextPayload;
  onClose: () => void;
  onSaveTransaction: (input: NewTransactionInput) => void;
  onOpenFormWithDraft: (draft: ParsedTransactionDraft) => void;
  onNavigateApp: (action: AppNavigationAction) => void;
}

const HISTORY_STORAGE_KEY = 'saku_savvy_threads_v1';

function loadSessions(): ChatSession[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions: ChatSession[]) {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sessions.slice(0, 15)));
  } catch {
    // Ignore storage quota issues
  }
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'Pagi';
  if (hour >= 11 && hour < 15) return 'Siang';
  if (hour >= 15 && hour < 18) return 'Sore';
  return 'Malam';
}

export function SavvyChatModal({
  isOpen,
  initialPrompt,
  userName,
  wallets,
  appContext,
  onClose,
  onSaveTransaction,
  onOpenFormWithDraft,
  onNavigateApp,
}: SavvyChatModalProps) {
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions());
  const [activeSessionId, setActiveSessionId] = useState<string>(() => `session-${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const discardRecordingRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const consumedInitialPromptRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    if (!isOpen && isRecording) {
      discardRecordingRef.current = true;
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    }
  }, [isOpen, isRecording]);

  const firstName = useMemo(() => {
    const trimmed = userName.trim();
    if (!trimmed) return 'teman';
    return trimmed.split(/\s+/)[0].toLowerCase();
  }, [userName]);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      consumedInitialPromptRef.current = null;
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (historyOpen) {
          triggerHaptic('dismiss');
          setHistoryOpen(false);
        } else {
          triggerHaptic('dismiss');
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, historyOpen, onClose]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const persistCurrentMessages = (nextMsgs: ChatMessage[], sessionId: string) => {
    if (nextMsgs.length === 0) return;
    const firstUserMsg = nextMsgs.find((m) => m.role === 'user')?.text || 'Foto struk';
    const title = firstUserMsg.slice(0, 42);
    const updatedSession: ChatSession = {
      id: sessionId,
      title,
      updatedAt: new Date().toISOString(),
      messages: nextMsgs,
    };
    setSessions((prev) => {
      const merged = [updatedSession, ...prev.filter((s) => s.id !== sessionId)].slice(0, 15);
      saveSessions(merged);
      return merged;
    });
  };

  const handleSendMessage = async (
    overrideText?: string,
    overrideAttachment?: { base64: string; mimeType: string; previewUrl: string }
  ) => {
    const textToSend = (overrideText ?? inputText).trim();
    const attachmentToSend = overrideAttachment ?? pendingImage;

    if ((!textToSend && !attachmentToSend) || isSending) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      text: textToSend || 'Tolong baca foto struk ini dan siapkan transaksinya.',
      imagePreviewUrl: attachmentToSend?.previewUrl,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!overrideText) setInputText('');
    setPendingImage(null);
    setIsSending(true);

    try {
      const historyTurns = messages.slice(-8).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await sendSavvyChatMessage({
        message: textToSend,
        history: historyTurns,
        attachment: attachmentToSend
          ? { base64: attachmentToSend.base64, mimeType: attachmentToSend.mimeType }
          : undefined,
        appContext,
        wallets,
      });

      const modelMsg: ChatMessage = {
        id: `msg-m-${Date.now()}`,
        role: 'model',
        text: res.reply,
        drafts: res.drafts,
        navigationActions: res.navigationActions,
        savedDraftIds: [],
      };

      const completed = [...nextMessages, modelMsg];
      setMessages(completed);
      persistCurrentMessages(completed, activeSessionId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal terhubung ke Kira AI.');
      persistCurrentMessages(nextMessages, activeSessionId);
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (
      isOpen &&
      initialPrompt &&
      initialPrompt.trim() &&
      consumedInitialPromptRef.current !== initialPrompt
    ) {
      consumedInitialPromptRef.current = initialPrompt;
      const freshId = `session-${Date.now()}`;
      setActiveSessionId(freshId);
      setMessages([]);
      void handleSendMessage(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    try {
      const compressed = await compressReceiptImage(file);
      if (messages.length === 0 && !inputText.trim()) {
        await handleSendMessage('Catat transaksi dari foto struk ini', compressed);
      } else {
        setPendingImage(compressed);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membaca foto.');
    }
  };

  const handleToggleVoice = async () => {
    setErrorMsg(null);
    if (isRecording && mediaRecorderRef.current) {
      discardRecordingRef.current = false;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Browser tidak mendukung rekaman mikrofon.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];
      const supportedType =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t))
          : undefined;
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);
      audioChunksRef.current = [];
      discardRecordingRef.current = false;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        if (discardRecordingRef.current) {
          discardRecordingRef.current = false;
          return;
        }
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 400) {
          setErrorMsg('Rekaman terlalu singkat. Ucapkan sedikit lebih panjang.');
          return;
        }

        setIsTranscribing(true);
        try {
          const { transcript } = await transcribeAudioAndParse({
            audioBlob: blob,
            wallets,
            mode: 'transcript_only',
          });
          if (transcript) {
            await handleSendMessage(transcript);
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses suara.');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg('Izin mikrofon ditolak. Aktifkan izin mic untuk mencatat pakai suara.');
    }
  };

  const handleCancelVoice = () => {
    if (isRecording && mediaRecorderRef.current) {
      discardRecordingRef.current = true;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSaveDraft = (messageId: string, draft: ParsedTransactionDraft) => {
    onSaveTransaction({
      type: draft.type,
      amount: draft.amount,
      title: draft.title,
      categoryId: draft.categoryId,
      walletId: draft.walletId,
      toWalletId: draft.toWalletId,
      dateISO: draft.dateISO,
      note: draft.note ?? draft.itemsSummary,
    });

    setMessages((prev) => {
      const updated = prev.map((m) =>
        m.id === messageId
          ? { ...m, savedDraftIds: [...(m.savedDraftIds ?? []), draft.id] }
          : m
      );
      persistCurrentMessages(updated, activeSessionId);
      return updated;
    });
  };

  const handleStartNewChat = () => {
    setActiveSessionId(`session-${Date.now()}`);
    setMessages([]);
    setPendingImage(null);
    setErrorMsg(null);
    setHistoryOpen(false);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSendMessage();
  };

  const activeMonthName = getLocalMonthName(new Date().getMonth(), 'Indonesia', false);

  const quickPrompts = [
    {
      id: 'summary',
      text: `Ringkas ${activeMonthName}-ku`,
      icon: PieChart,
      action: () => void handleSendMessage(`Ringkas keuangan ${activeMonthName}-ku secara singkat dan jelas`),
    },
    {
      id: 'tips',
      text: 'Tips hemat bulan ini',
      icon: TrendingDown,
      action: () =>
        void handleSendMessage('Berikan tips hemat yang paling relevan dengan pengeluaranku bulan ini'),
    },
    {
      id: 'receipt',
      text: 'Catat dari foto struk',
      icon: Receipt,
      action: () => fileInputRef.current?.click(),
    },
    {
      id: 'afford',
      text: 'Aman beli HP 5 juta bulan ini?',
      icon: Smartphone,
      action: () => void handleSendMessage('Aman beli HP 5 juta bulan ini?'),
    },
  ];

  const hasTypedOrImage = Boolean(inputText.trim() || pendingImage);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: 'spring', damping: 32, stiffness: 360 }}
          role="dialog"
          aria-modal="true"
          aria-label="Kira AI Asisten Saku"
          data-testid="savvy-chat-modal"
          className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#0E1109] text-white"
        >
          {/* Ambient radial olive glow matching reference screenshot */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(var(--saku-accent-rgb),0.16),transparent_70%)]"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            data-testid="savvy-file-input"
          />

          {/* Top Bar */}
          <header className="relative z-10 mx-auto flex w-full max-w-xl shrink-0 items-center justify-between px-5 pt-[max(env(safe-area-inset-top),14px)] pb-3">
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Tutup Kira"
              data-testid="savvy-close-btn"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.08] text-white transition-colors hover:bg-white/[0.15]"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-base font-bold tracking-tight text-white">Kira</h2>

            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              aria-label="Riwayat obrolan Kira"
              data-testid="savvy-history-btn"
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                historyOpen
                  ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                  : 'bg-white/[0.08] text-white hover:bg-white/[0.15]'
              }`}
            >
              <History className="h-5 w-5" />
            </button>
          </header>

          {/* Main Scrollable Content */}
          <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-4">
            {historyOpen ? (
              <div className="py-3 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">Riwayat Obrolan</h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStartNewChat}
                      className="rounded-full bg-saku-lime px-3.5 py-1.5 text-xs font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
                    >
                      + Obrolan Baru
                    </button>
                    {sessions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSessions([]);
                          saveSessions([]);
                        }}
                        aria-label="Hapus semua riwayat"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[#F26D6D] hover:bg-white/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {sessions.length === 0 ? (
                  <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center text-sm text-[#9EA496]">
                    Belum ada riwayat obrolan tersimpan.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {sessions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setActiveSessionId(s.id);
                          setMessages(s.messages);
                          setHistoryOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                          s.id === activeSessionId
                            ? 'border-saku-lime/50 bg-[#1B1F14]'
                            : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-white">{s.title}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#8D9386]">
                            <Clock className="h-3 w-3" />
                            <span>{s.messages.length} pesan</span>
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9EA496]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-1 flex-col justify-center py-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)] shadow-md">
                  <Sparkles className="h-5 w-5 stroke-[2.2]" />
                </div>

                <h1 className="mt-5 font-display text-[32px] font-extrabold leading-[1.14] tracking-tight text-white">
                  {getTimeGreeting()}, {firstName}. Mau tanya apa?
                </h1>

                <div className="mt-7 space-y-2.5">
                  {quickPrompts.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`savvy-prompt-${item.id}`}
                        onClick={item.action}
                        className="flex w-full items-center justify-between gap-3 rounded-[22px] bg-white/[0.06] px-4 py-3.5 text-left transition-colors hover:bg-white/[0.1] active:scale-[0.99]"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <Icon className="h-5 w-5 shrink-0 text-saku-lime stroke-[2.1]" />
                          <span className="text-[15px] font-semibold leading-snug text-white">
                            {item.text}
                          </span>
                        </div>
                        <ArrowUpRight className="h-4.5 w-4.5 shrink-0 text-[#6F7568]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-3">
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleStartNewChat}
                    className="rounded-full bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-[#9EA496] hover:bg-white/[0.1] hover:text-white"
                  >
                    + Mulai obrolan baru
                  </button>
                </div>

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[85%] space-y-2 rounded-[22px] rounded-br-md bg-[#23281A] px-4 py-3 text-sm text-white ring-1 ring-white/10">
                        {msg.imagePreviewUrl && (
                          <img
                            src={msg.imagePreviewUrl}
                            alt="Lampiran struk"
                            className="max-h-44 w-full rounded-xl object-cover"
                          />
                        )}
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    ) : (
                      <div className="w-full max-w-[92%] space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)]">
                            <Sparkles className="h-3.5 w-3.5 stroke-[2.3]" />
                          </span>
                          <div className="min-w-0 flex-1 rounded-[22px] rounded-tl-md bg-white/[0.06] px-4 py-3.5 ring-1 ring-white/[0.08]">
                            <KiraMessageContent text={msg.text} />
                          </div>
                        </div>

                        {/* Interactive Transaction Draft Cards */}
                        {msg.drafts && msg.drafts.length > 0 && (
                          <div className="pl-9 space-y-2">
                            {msg.drafts.map((draft) => {
                              const isSaved = msg.savedDraftIds?.includes(draft.id) ?? false;
                              return (
                                <div
                                  key={draft.id}
                                  data-testid="savvy-tx-draft-card"
                                  className="rounded-2xl border border-saku-lime/30 bg-[#171B11] p-3.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-saku-lime">
                                        <AppIcon icon={draft.categoryEmoji} className="h-4.5 w-4.5" />
                                      </span>
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-white">
                                          {draft.title}
                                        </p>
                                        <p className="truncate text-xs text-[#9EA496]">
                                          {draft.categoryLabel} · {draft.walletName}
                                          {draft.toWalletName ? ` → ${draft.toWalletName}` : ''}
                                        </p>
                                      </div>
                                    </div>
                                    <span
                                      className={`shrink-0 text-sm font-extrabold tabular-nums ${
                                        draft.type === 'income'
                                          ? 'text-saku-lime'
                                          : draft.type === 'transfer'
                                            ? 'text-white'
                                            : 'text-[#F26D6D]'
                                      }`}
                                    >
                                      {formatIDR(
                                        draft.type === 'expense' ? -draft.amount : draft.amount,
                                        { showSign: draft.type !== 'transfer' }
                                      )}
                                    </span>
                                  </div>

                                  <p className="mt-2 text-[11px] text-[#8D9386]">
                                    {formatDateTimeLabel(draft.dateISO)}
                                    {draft.itemsSummary ? ` · ${draft.itemsSummary}` : ''}
                                  </p>

                                  <div className="mt-3 flex items-center gap-2">
                                    {isSaved ? (
                                      <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-saku-lime/20 px-3.5 text-xs font-bold text-saku-lime">
                                        <Check className="h-3.5 w-3.5" /> Tersimpan
                                      </span>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          data-testid="savvy-save-draft-btn"
                                          onClick={() => handleSaveDraft(msg.id, draft)}
                                          className="h-9 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95 hover:bg-saku-lime-hover"
                                        >
                                          Simpan Transaksi
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onClose();
                                            onOpenFormWithDraft(draft);
                                          }}
                                          className="h-9 rounded-full bg-white/10 px-3.5 text-xs font-bold text-white hover:bg-white/15"
                                        >
                                          Ubah
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Interactive App Navigation Action Pills */}
                        {msg.navigationActions && msg.navigationActions.length > 0 && (
                          <div className="pl-9 flex flex-wrap gap-2">
                            {msg.navigationActions.map((act) => (
                              <button
                                key={`${msg.id}-${act.label}`}
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onNavigateApp(act);
                                }}
                                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3.5 text-xs font-bold text-saku-lime hover:bg-white/[0.14]"
                              >
                                <span>{act.label}</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {(isSending || isTranscribing) && (
                  <div className="flex items-start gap-2.5" aria-busy="true">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-saku-lime/20 text-saku-lime">
                      <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                    </span>
                    <div className="w-56 space-y-2 rounded-[22px] rounded-tl-md bg-white/[0.06] px-4 py-3">
                      <span className="block text-[11px] font-semibold text-[#9EA496]">
                        {isTranscribing
                          ? 'Mengubah suara menjadi teks...'
                          : 'Kira sedang menyusun jawaban...'}
                      </span>
                      <div className="h-2 w-full rounded-full saku-shimmer" />
                      <div className="h-2 w-3/4 rounded-full saku-shimmer" />
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Bottom Composer */}
          <div className="relative z-10 mx-auto w-full max-w-xl px-5 pt-2 pb-[max(env(safe-area-inset-bottom),16px)]">
            {errorMsg && (
              <div
                role="alert"
                className="mb-2.5 flex items-center justify-between gap-2 rounded-2xl border border-[#F26D6D]/30 bg-[#2C1616] px-3.5 py-2 text-xs text-[#FCA5A5]"
              >
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="font-bold text-white"
                >
                  Tutup
                </button>
              </div>
            )}

            {pendingImage && (
              <div className="mb-2.5 flex items-center justify-between gap-2 rounded-2xl bg-[#1B1E16] p-2 ring-1 ring-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={pendingImage.previewUrl}
                    alt="Pratinjau struk"
                    className="h-10 w-10 rounded-xl object-cover"
                  />
                  <span className="truncate text-xs font-medium text-[#9EA496]">
                    Foto struk siap dikirim
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {isRecording && (
              <div className="mb-2.5 flex items-center justify-between gap-2 rounded-full border border-saku-lime/35 bg-[#1B2113] px-3.5 py-2">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-saku-lime" />
                  <span className="text-xs font-bold text-white">Merekam suara...</span>
                  <span className="text-xs font-extrabold tabular-nums text-saku-lime">
                    {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
                    {String(recordSeconds % 60).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCancelVoice}
                    className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/15"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleVoice()}
                    className="rounded-full bg-saku-lime px-3 py-1 text-[11px] font-extrabold text-[var(--saku-accent-fg)]"
                  >
                    Kirim
                  </button>
                </div>
              </div>
            )}

            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2 rounded-full border border-white/10 bg-[#1B1E16] px-2.5 py-1.5 shadow-lg"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Lampirkan foto struk"
                data-testid="savvy-attach-btn"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#9EA496] transition-colors hover:bg-white/10 hover:text-white"
              >
                <Paperclip className="h-5 w-5" />
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                data-testid="savvy-chat-input"
                placeholder={
                  isRecording ? 'Mendengarkan suara...' : 'Tanya atau catat...'
                }
                disabled={isRecording}
                className="h-10 flex-1 bg-transparent text-sm text-white placeholder:text-[#7B8273] focus:outline-none"
              />

              {hasTypedOrImage ? (
                <button
                  type="submit"
                  disabled={isSending}
                  aria-label="Kirim pesan"
                  data-testid="savvy-send-btn"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-saku-lime text-[var(--saku-accent-fg)] transition-transform active:scale-95 disabled:opacity-50"
                >
                  <ArrowUp className="h-5 w-5 stroke-[2.5]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  aria-label={isRecording ? 'Berhenti merekam' : 'Rekam suara'}
                  data-testid="savvy-voice-btn"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                    isRecording
                      ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                      : 'text-[#9EA496] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {isRecording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
                </button>
              )}
            </form>

            <p className="mt-2 text-center text-[11px] font-medium text-[#6F7568]">
              AI bisa keliru. Cek angka sebelum menyimpan.
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
