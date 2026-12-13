import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  Receipt,
  Sparkles,
  Trash2,
  User,
  Users,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CATEGORIES } from '../../data/mockFinance';
import type { AppThemeMode, Wallet } from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import {
  buildSplitBillShareText,
  calculateSplitBill,
  type SplitBillCommitPayload,
  type SplitMode,
  type SplitParticipantInput,
  type SplitPayer,
  type SplitTaxMode,
} from '../../utils/splitBill';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { BottomSelectModal, BottomSelectTrigger } from '../shared/BottomSelectModal';

export interface SplitBillPrefill {
  title?: string;
  totalAmount?: number;
  walletId?: string;
  categoryId?: string;
  fromTransactionId?: string;
}

interface SplitBillModalProps {
  isOpen: boolean;
  wallets: Wallet[];
  defaultWalletId?: string;
  suggestedFriends?: string[];
  prefill?: SplitBillPrefill | null;
  theme?: AppThemeMode;
  onClose: () => void;
  onSave: (payload: SplitBillCommitPayload) => void;
  onNotify?: (message: string) => void;
}

const TITLE_PRESETS = ['Makan bareng', 'Ngopi sore', 'Patungan kado', 'Belanja grup'] as const;
const DUE_PRESETS = ['Segera', 'Besok', 'Akhir minggu', 'Gajian'] as const;

function makeInitialParticipants(initialTotal: number): SplitParticipantInput[] {
  const half = initialTotal > 0 ? Math.floor(initialTotal / 2) : 0;
  return [
    { id: 'self', name: 'Saya', isSelf: true, customAmount: half },
    {
      id: 'friend-1',
      name: 'Teman 1',
      isSelf: false,
      customAmount: initialTotal > 0 ? initialTotal - half : 0,
    },
  ];
}

export function SplitBillModal({
  isOpen,
  wallets,
  defaultWalletId,
  suggestedFriends = [],
  prefill,
  theme = 'dark',
  onClose,
  onSave,
  onNotify,
}: SplitBillModalProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Info & mode
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<SplitMode>('equal');
  const [subtotalText, setSubtotalText] = useState('');

  // Step 2: Participants & extras
  const [participants, setParticipants] = useState<SplitParticipantInput[]>(() =>
    makeInitialParticipants(0)
  );
  const [newFriendName, setNewFriendName] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [taxMode, setTaxMode] = useState<SplitTaxMode>('percent');
  const [taxText, setTaxText] = useState('');
  const [shippingText, setShippingText] = useState('');
  const [discountText, setDiscountText] = useState('');

  // Step 3: Payer & due date
  const [payer, setPayer] = useState<SplitPayer>('self');
  const [payerFriendId, setPayerFriendId] = useState<string>('friend-1');
  const [walletId, setWalletId] = useState<string>(defaultWalletId ?? wallets[0]?.id ?? '');
  const [recordWalletExpense, setRecordWalletExpense] = useState<boolean>(true);
  const [dueDateLabel, setDueDateLabel] = useState<string>('Segera');
  const [activePicker, setActivePicker] = useState<'wallet' | 'friend' | null>(null);

  // Step 4 & validation
  const [copied, setCopied] = useState(false);
  const [stepError, setStepError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const initialTotal =
      prefill?.totalAmount && prefill.totalAmount > 0 ? Math.round(prefill.totalAmount) : 0;
    setStep(1);
    setTitle(prefill?.title ?? '');
    setMode('equal');
    setSubtotalText(initialTotal > 0 ? String(initialTotal) : '');
    setParticipants(makeInitialParticipants(initialTotal));
    setNewFriendName('');
    setShowExtras(false);
    setTaxMode('percent');
    setTaxText('');
    setShippingText('');
    setDiscountText('');
    setPayer('self');
    setPayerFriendId('friend-1');
    setWalletId(prefill?.walletId ?? defaultWalletId ?? wallets[0]?.id ?? '');
    setRecordWalletExpense(!prefill?.fromTransactionId);
    setDueDateLabel('Segera');
    setActivePicker(null);
    setCopied(false);
    setStepError('');
  }, [isOpen, prefill, defaultWalletId, wallets]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activePicker) {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activePicker, onClose]);

  const parsedSubtotal = Number(subtotalText.replace(/\D/g, '')) || 0;
  const parsedTax = Number(taxText.replace(/[^\d.]/g, '')) || 0;
  const parsedShipping = Number(shippingText.replace(/\D/g, '')) || 0;
  const parsedDiscount = Number(discountText.replace(/\D/g, '')) || 0;

  const calculation = useMemo(
    () =>
      calculateSplitBill({
        mode,
        subtotal: parsedSubtotal,
        taxMode,
        taxValue: parsedTax,
        shippingFee: parsedShipping,
        discount: parsedDiscount,
        participants,
      }),
    [mode, parsedSubtotal, taxMode, parsedTax, parsedShipping, parsedDiscount, participants]
  );

  const friendsList = useMemo(
    () => participants.filter((p) => !p.isSelf),
    [participants]
  );

  const activePayerFriend = useMemo(
    () => friendsList.find((f) => f.id === payerFriendId) ?? friendsList[0],
    [friendsList, payerFriendId]
  );

  const unusedSuggestions = useMemo(() => {
    const existingLower = new Set(participants.map((p) => p.name.trim().toLowerCase()));
    return suggestedFriends
      .filter((name) => name.trim() && !existingLower.has(name.trim().toLowerCase()))
      .slice(0, 5);
  }, [participants, suggestedFriends]);

  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  const handleSwitchMode = (nextMode: SplitMode) => {
    if (nextMode === mode) return;
    triggerHaptic('tap');
    setStepError('');
    if (nextMode === 'custom') {
      const currentCustomSum = participants.reduce((s, p) => s + p.customAmount, 0);
      if (currentCustomSum === 0 && parsedSubtotal > 0 && participants.length > 0) {
        const evenBase = Math.floor(parsedSubtotal / participants.length);
        const rem = parsedSubtotal % participants.length;
        setParticipants((prev) =>
          prev.map((p, idx) => ({
            ...p,
            customAmount: evenBase + (idx < rem ? 1 : 0),
          }))
        );
      }
    } else {
      const customSum = participants.reduce((s, p) => s + p.customAmount, 0);
      if (customSum > 0) {
        setSubtotalText(String(customSum));
      }
    }
    setMode(nextMode);
  };

  const handleAddFriend = (explicitName?: string) => {
    const candidate = (explicitName ?? newFriendName).trim();
    const nextIdx = friendsList.length + 1;
    const finalName = candidate || `Teman ${nextIdx}`;
    const newId = `friend-${Date.now()}-${nextIdx}`;
    triggerHaptic('tap');
    setParticipants((prev) => [
      ...prev,
      { id: newId, name: finalName, isSelf: false, customAmount: 0 },
    ]);
    if (!explicitName) setNewFriendName('');
    setStepError('');
  };

  const handleRenameParticipant = (id: string, value: string) => {
    setParticipants((prev) => prev.map((p) => (p.id === id ? { ...p, name: value } : p)));
    setStepError('');
  };

  const handleChangeCustomAmount = (id: string, rawDigits: string) => {
    const amount = Number(rawDigits.replace(/\D/g, '')) || 0;
    setParticipants((prev) => prev.map((p) => (p.id === id ? { ...p, customAmount: amount } : p)));
    setStepError('');
  };

  const handleRemoveParticipant = (id: string) => {
    if (friendsList.length <= 1) return;
    triggerHaptic('tap');
    setParticipants((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (payerFriendId === id) {
        const firstFriend = next.find((p) => !p.isSelf);
        if (firstFriend) setPayerFriendId(firstFriend.id);
      }
      return next;
    });
  };

  const handleCopySummary = async () => {
    const text = buildSplitBillShareText(calculation, {
      title: title.trim() || 'Patungan Bareng',
      payer,
      payerFriendId: activePayerFriend?.id,
      payerFriendName: activePayerFriend?.name,
    });
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      triggerHaptic('success');
      setCopied(true);
      onNotify?.('Ringkasan patungan disalin untuk WhatsApp');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      triggerHaptic('tap');
      onNotify?.('Ringkasan siap dibagikan');
    }
  };

  const handleCommit = () => {
    onSave({
      title: title.trim(),
      payer,
      payerFriendId: payer === 'friend' ? activePayerFriend?.id : undefined,
      payerFriendName: payer === 'friend' ? activePayerFriend?.name : undefined,
      dueDateLabel: dueDateLabel.trim() || 'Segera',
      walletId: walletId || wallets[0]?.id || '',
      recordWalletExpense: payer === 'self' ? recordWalletExpense : false,
      categoryId: prefill?.categoryId ?? CATEGORIES.find((c) => c.id === 'food')?.id ?? 'food',
      calculation,
    });
    onClose();
  };

  const handleNext = () => {
    setStepError('');
    if (step === 1) {
      if (!title.trim()) {
        triggerHaptic('warning');
        setStepError('Masukkan nama patungan terlebih dahulu.');
        return;
      }
      if (mode === 'equal' && parsedSubtotal <= 0) {
        triggerHaptic('warning');
        setStepError('Masukkan subtotal tagihan lebih dari Rp 0.');
        return;
      }
      triggerHaptic('tap');
      setStep(2);
      return;
    }

    if (step === 2) {
      const validFriends = calculation.shares.filter(
        (s) => !s.isSelf && s.name.trim().length > 0
      );
      if (validFriends.length === 0) {
        triggerHaptic('warning');
        setStepError('Tambahkan minimal 1 teman untuk patungan.');
        return;
      }
      if (calculation.grandTotal <= 0) {
        triggerHaptic('warning');
        setStepError('Nominal total tagihan harus lebih dari Rp 0.');
        return;
      }
      triggerHaptic('tap');
      setStep(3);
      return;
    }

    if (step === 3) {
      triggerHaptic('tap');
      setStep(4);
      return;
    }

    handleCommit();
  };

  const stepTitles: Record<1 | 2 | 3 | 4, string> = {
    1: 'Acara & cara bagi tagihan',
    2: 'Peserta & rincian biaya',
    3: 'Siapa yang bayar dulu?',
    4: 'Ringkasan patungan',
  };

  const hasExtras = parsedTax > 0 || parsedShipping > 0 || parsedDiscount > 0;

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  const subtleBoxClass = surface.isDarkSheet
    ? 'border border-white/10 bg-white/[0.04]'
    : 'border border-neutral-200/80 bg-[#F7F8F5]';

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="split-bill-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="split-bill-title"
          data-testid="split-bill-modal"
        >
          <div onClick={handleDismiss} className="fixed inset-0 bg-black/75" />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
              surface.isDarkSheet
                ? 'bg-[#171A12] text-white border border-white/10'
                : 'bg-white text-neutral-900'
            }`}
          >
            {/* Header + 4-step progress */}
            <div className="px-5 pt-4 pb-3 shrink-0">
              <div className="flex items-center justify-between gap-2">
                {step > 1 ? (
                  <button
                    type="button"
                    data-testid="split-back-btn"
                    onClick={() => {
                      setStepError('');
                      triggerHaptic('tap');
                      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                    }}
                    aria-label="Langkah sebelumnya"
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${surface.iconCircle}`}
                  >
                    <ArrowLeft className="h-4.5 w-4.5" />
                  </button>
                ) : (
                  <div className="h-10 w-10 shrink-0" aria-hidden="true" />
                )}

                <div className="text-center min-w-0">
                  <p
                    data-testid="split-step-indicator"
                    className={`text-[11px] font-bold uppercase tracking-wider ${surface.secondaryText}`}
                  >
                    Langkah {step} dari 4
                  </p>
                  <h2
                    id="split-bill-title"
                    className={`truncate font-display text-base font-extrabold ${surface.primaryText}`}
                  >
                    {stepTitles[step]}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Tutup"
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${surface.iconCircle}`}
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* 4-segment indicator */}
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((num) => (
                  <div
                    key={num}
                    className={`h-1.5 rounded-full transition-colors ${
                      num <= step
                        ? 'bg-saku-lime'
                        : surface.isDarkSheet
                          ? 'bg-white/12'
                          : 'bg-neutral-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Step Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2 space-y-4">
              {step === 1 && (
                <>
                  {prefill?.fromTransactionId && (
                    <div
                      className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 ${
                        surface.isDarkSheet ? 'bg-saku-lime/12 text-saku-lime' : 'bg-neutral-100 text-neutral-800'
                      }`}
                    >
                      <Users className="h-4 w-4 shrink-0" />
                      <p className="text-xs font-semibold">
                        Diisi otomatis dari transaksi tercatat — tidak memotong dompet lagi.
                      </p>
                    </div>
                  )}

                  <div>
                    <p className={`mb-2 text-xs font-bold ${surface.secondaryText}`}>
                      Pilih cepat acara
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TITLE_PRESETS.map((preset) => {
                        const active = title === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setTitle(preset);
                              setStepError('');
                            }}
                            className={`h-9 rounded-full px-3.5 text-xs font-bold transition-colors ${
                              active ? surface.pillActive : surface.pillInactive
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="split-title"
                      className={`mb-1.5 block text-xs font-bold ${surface.secondaryText}`}
                    >
                      Nama patungan / acara
                    </label>
                    <input
                      id="split-title"
                      data-testid="split-title-input"
                      type="text"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        setStepError('');
                      }}
                      placeholder="Mis. Makan bareng UENA, Ngopi sore"
                      className={`h-12 w-full rounded-2xl border px-3.5 text-sm font-semibold focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div>
                    <p className={`mb-2 text-xs font-bold ${surface.secondaryText}`}>
                      Cara bagi tagihan
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        data-testid="split-mode-equal"
                        onClick={() => handleSwitchMode('equal')}
                        className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                          mode === 'equal'
                            ? 'border-saku-lime bg-saku-lime/15'
                            : surface.isDarkSheet
                              ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                              : 'border-neutral-200 bg-[#F7F8F5] hover:bg-neutral-100'
                        }`}
                      >
                        <span className={`text-sm font-extrabold ${surface.primaryText}`}>
                          Bagi Rata
                        </span>
                        <span className={`mt-0.5 text-[11px] leading-snug ${surface.secondaryText}`}>
                          Total dibagi sama rata ke semua peserta
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="split-mode-custom"
                        onClick={() => handleSwitchMode('custom')}
                        className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                          mode === 'custom'
                            ? 'border-saku-lime bg-saku-lime/15'
                            : surface.isDarkSheet
                              ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                              : 'border-neutral-200 bg-[#F7F8F5] hover:bg-neutral-100'
                        }`}
                      >
                        <span className={`text-sm font-extrabold ${surface.primaryText}`}>
                          Atur Per Orang
                        </span>
                        <span className={`mt-0.5 text-[11px] leading-snug ${surface.secondaryText}`}>
                          Beda menu / nominal tiap orang
                        </span>
                      </button>
                    </div>
                  </div>

                  {mode === 'equal' ? (
                    <div className={`rounded-2xl p-4 ${subtleBoxClass}`}>
                      <label
                        htmlFor="split-subtotal"
                        className={`block text-xs font-bold ${surface.secondaryText}`}
                      >
                        Subtotal tagihan (Rp)
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className={`text-base font-bold ${surface.secondaryText}`}>Rp</span>
                        <input
                          id="split-subtotal"
                          data-testid="split-subtotal-input"
                          type="text"
                          inputMode="numeric"
                          value={subtotalText}
                          onChange={(e) => {
                            setSubtotalText(e.target.value.replace(/\D/g, ''));
                            setStepError('');
                          }}
                          placeholder="150000"
                          className={`h-11 w-full bg-transparent font-display text-2xl font-extrabold tabular-nums focus:outline-none ${surface.primaryText}`}
                        />
                      </div>
                      {parsedSubtotal > 0 && (
                        <p className={`mt-1 text-xs font-bold tabular-nums ${surface.secondaryText}`}>
                          {formatIDR(parsedSubtotal)} · lanjut untuk atur peserta &amp; pajak
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className={`rounded-2xl p-4 ${subtleBoxClass}`}>
                      <p className={`text-xs font-bold ${surface.primaryText}`}>
                        Nominal per orang diatur di langkah berikutnya
                      </p>
                      <p className={`mt-1 text-[11px] leading-relaxed ${surface.secondaryText}`}>
                        Kamu bisa masukkan harga pesanan masing-masing lalu tambahkan pajak/ongkir secara proporsional.
                      </p>
                    </div>
                  )}
                </>
              )}

              {step === 2 && (
                <>
                  {/* Add friend row */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className={`text-xs font-bold ${surface.secondaryText}`}>
                        Peserta ({calculation.shares.length} orang)
                      </p>
                      <p className={`text-xs font-extrabold tabular-nums ${surface.accentTextOnSurface}`}>
                        Total: {formatIDR(calculation.grandTotal)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        data-testid="split-new-friend-input"
                        value={newFriendName}
                        onChange={(e) => setNewFriendName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddFriend();
                          }
                        }}
                        placeholder="Tambah nama teman..."
                        className={`h-11 flex-1 rounded-2xl border px-3.5 text-sm font-medium focus:outline-none ${inputClass}`}
                      />
                      <button
                        type="button"
                        data-testid="split-add-friend-btn"
                        onClick={() => handleAddFriend()}
                        className={`flex h-11 shrink-0 items-center gap-1 rounded-2xl px-3.5 text-xs font-bold transition-colors ${
                          surface.isDarkSheet
                            ? 'bg-white/10 text-white hover:bg-white/20'
                            : 'bg-[#0E1109] text-saku-lime hover:bg-neutral-800'
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                        <span>Tambah</span>
                      </button>
                    </div>

                    {unusedSuggestions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {unusedSuggestions.map((friend) => (
                          <button
                            key={friend}
                            type="button"
                            onClick={() => handleAddFriend(friend)}
                            className={`h-8 rounded-full px-3 text-[11px] font-bold transition-colors ${surface.pillInactive}`}
                          >
                            + {friend}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Participant rows */}
                  <div className={`divide-y rounded-2xl ${surface.divider} ${subtleBoxClass}`}>
                    {participants.map((p) => {
                      const shareEntry = calculation.shares.find((s) => s.id === p.id);
                      const finalShare = shareEntry?.share ?? 0;

                      return (
                        <div
                          key={p.id}
                          data-testid={`split-participant-${p.id}`}
                          className="flex items-center justify-between gap-2.5 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                                p.isSelf
                                  ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                                  : surface.isDarkSheet
                                    ? 'bg-white/10 text-white'
                                    : 'bg-neutral-200 text-neutral-800'
                              }`}
                            >
                              {(p.name.trim().charAt(0) || '?').toUpperCase()}
                            </span>

                            {p.isSelf ? (
                              <span className={`truncate text-sm font-bold ${surface.primaryText}`}>
                                Saya
                              </span>
                            ) : (
                              <input
                                type="text"
                                value={p.name}
                                onChange={(e) => handleRenameParticipant(p.id, e.target.value)}
                                aria-label="Nama teman"
                                className={`h-9 w-full min-w-0 rounded-lg border border-transparent bg-transparent px-1.5 text-sm font-semibold focus:outline-none ${
                                  surface.isDarkSheet
                                    ? 'text-white focus:border-white/15 focus:bg-white/[0.05]'
                                    : 'text-neutral-900 focus:border-neutral-300 focus:bg-white'
                                }`}
                              />
                            )}
                          </div>

                          {mode === 'custom' && (
                            <input
                              type="text"
                              inputMode="numeric"
                              data-testid={`split-custom-amount-${p.id}`}
                              value={p.customAmount > 0 ? String(p.customAmount) : ''}
                              onChange={(e) => handleChangeCustomAmount(p.id, e.target.value)}
                              placeholder="0"
                              aria-label={`Nominal item ${p.name}`}
                              className={`h-9 w-24 shrink-0 rounded-xl border px-2.5 text-right text-xs font-bold tabular-nums focus:outline-none ${inputClass}`}
                            />
                          )}

                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="text-right">
                              <p
                                className={`font-display text-sm font-extrabold tabular-nums ${surface.accentTextOnSurface}`}
                              >
                                {formatIDR(finalShare)}
                              </p>
                              {mode === 'custom' &&
                                shareEntry &&
                                shareEntry.extraAmount !== 0 && (
                                  <p className={`text-[10px] tabular-nums ${surface.secondaryText}`}>
                                    {shareEntry.extraAmount > 0 ? '+' : ''}
                                    {formatIDR(shareEntry.extraAmount)}
                                  </p>
                                )}
                            </div>

                            {!p.isSelf && friendsList.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveParticipant(p.id)}
                                aria-label={`Hapus ${p.name}`}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-red-500/15 hover:text-[#EF4444]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Collapsible Tax / Shipping / Discount */}
                  <div className={`rounded-2xl ${subtleBoxClass}`}>
                    <button
                      type="button"
                      data-testid="split-extras-toggle"
                      onClick={() => setShowExtras((v) => !v)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Receipt className={`h-4 w-4 shrink-0 ${surface.accentTextOnSurface}`} />
                        <span className={`text-xs font-bold ${surface.primaryText}`}>
                          Pajak, Ongkir &amp; Diskon
                        </span>
                        {hasExtras && (
                          <span
                            className={`truncate text-[11px] font-bold tabular-nums ${surface.accentTextOnSurface}`}
                          >
                            · {formatIDR(calculation.grandTotal)}
                          </span>
                        )}
                      </div>
                      {showExtras ? (
                        <ChevronUp className={`h-4 w-4 shrink-0 ${surface.secondaryText}`} />
                      ) : (
                        <ChevronDown className={`h-4 w-4 shrink-0 ${surface.secondaryText}`} />
                      )}
                    </button>

                    {showExtras && (
                      <div className={`space-y-3 border-t px-3.5 py-3 ${surface.divider}`}>
                        <div>
                          <div className="mb-1 flex items-center justify-between">
                            <label
                              htmlFor="split-tax"
                              className={`text-[11px] font-semibold ${surface.secondaryText}`}
                            >
                              Pajak / Servis (PB1)
                            </label>
                            <div
                              className={`flex rounded-lg p-0.5 ${
                                surface.isDarkSheet ? 'bg-white/[0.06]' : 'bg-neutral-200/80'
                              }`}
                            >
                              <button
                                type="button"
                                data-testid="split-tax-mode-percent"
                                onClick={() => setTaxMode('percent')}
                                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                  taxMode === 'percent' ? surface.pillActive : surface.secondaryText
                                }`}
                              >
                                %
                              </button>
                              <button
                                type="button"
                                data-testid="split-tax-mode-amount"
                                onClick={() => setTaxMode('amount')}
                                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                  taxMode === 'amount' ? surface.pillActive : surface.secondaryText
                                }`}
                              >
                                Rp
                              </button>
                            </div>
                          </div>
                          <input
                            id="split-tax"
                            data-testid="split-tax-input"
                            type="text"
                            inputMode="decimal"
                            value={taxText}
                            onChange={(e) => setTaxText(e.target.value.replace(/[^\d.]/g, ''))}
                            placeholder={taxMode === 'percent' ? 'Mis. 10 (untuk 10%)' : 'Mis. 15000'}
                            className={`h-10 w-full rounded-xl border px-3 text-sm font-medium tabular-nums focus:outline-none ${inputClass}`}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor="split-shipping"
                              className={`mb-1 block text-[11px] font-semibold ${surface.secondaryText}`}
                            >
                              Ongkir / Lainnya
                            </label>
                            <input
                              id="split-shipping"
                              data-testid="split-shipping-input"
                              type="text"
                              inputMode="numeric"
                              value={shippingText}
                              onChange={(e) => setShippingText(e.target.value.replace(/\D/g, ''))}
                              placeholder="Rp 0"
                              className={`h-10 w-full rounded-xl border px-3 text-sm font-medium tabular-nums focus:outline-none ${inputClass}`}
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="split-discount"
                              className={`mb-1 block text-[11px] font-semibold ${surface.secondaryText}`}
                            >
                              Diskon / Promo
                            </label>
                            <input
                              id="split-discount"
                              data-testid="split-discount-input"
                              type="text"
                              inputMode="numeric"
                              value={discountText}
                              onChange={(e) => setDiscountText(e.target.value.replace(/\D/g, ''))}
                              placeholder="Rp 0"
                              className={`h-10 w-full rounded-xl border px-3 text-sm font-medium tabular-nums focus:outline-none ${inputClass}`}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      data-testid="split-payer-self"
                      onClick={() => setPayer('self')}
                      className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                        payer === 'self'
                          ? 'border-saku-lime bg-saku-lime/15'
                          : surface.isDarkSheet
                            ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                            : 'border-neutral-200 bg-[#F7F8F5] hover:bg-neutral-100'
                      }`}
                    >
                      <span className={`text-sm font-extrabold ${surface.primaryText}`}>
                        Saya bayar dulu
                      </span>
                      <span className={`mt-0.5 text-[11px] ${surface.secondaryText}`}>
                        Teman tercatat berhutang ke kamu
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="split-payer-friend"
                      onClick={() => setPayer('friend')}
                      className={`flex flex-col rounded-2xl border p-3.5 text-left transition-all ${
                        payer === 'friend'
                          ? 'border-saku-lime bg-saku-lime/15'
                          : surface.isDarkSheet
                            ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                            : 'border-neutral-200 bg-[#F7F8F5] hover:bg-neutral-100'
                      }`}
                    >
                      <span className={`text-sm font-extrabold ${surface.primaryText}`}>
                        Teman bayar dulu
                      </span>
                      <span className={`mt-0.5 text-[11px] ${surface.secondaryText}`}>
                        Bagianmu masuk ke daftar hutang
                      </span>
                    </button>
                  </div>

                  {payer === 'self' ? (
                    <div className={`space-y-3 rounded-2xl p-4 ${subtleBoxClass}`}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={recordWalletExpense}
                        data-testid="split-record-tx-toggle"
                        onClick={() => setRecordWalletExpense((v) => !v)}
                        className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
                      >
                        <div className="min-w-0">
                          <p className={`text-xs font-extrabold ${surface.primaryText}`}>
                            Catat ke pengeluaran dompet
                          </p>
                          <p className={`text-[11px] ${surface.secondaryText}`}>
                            {prefill?.fromTransactionId
                              ? 'Sudah tercatat dari transaksi — matikan agar tidak dobel'
                              : 'Otomatis kurangi saldo dompet pilihanmu'}
                          </p>
                        </div>
                        <span
                          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                            recordWalletExpense
                              ? 'bg-saku-lime'
                              : surface.isDarkSheet
                                ? 'bg-white/15'
                                : 'bg-neutral-300'
                          }`}
                        >
                          <span
                            className={`absolute top-1 left-1 h-5 w-5 rounded-full transition-transform ${
                              recordWalletExpense ? 'translate-x-5 bg-[#0E1109]' : 'translate-x-0 bg-white'
                            }`}
                          />
                        </span>
                      </button>

                      {recordWalletExpense && wallets.length > 0 && (
                        <div>
                          <label
                            htmlFor="split-wallet"
                            className={`mb-2 block text-xs font-bold ${surface.secondaryText}`}
                          >
                            Dompet pembayaran
                          </label>
                          <BottomSelectTrigger
                            id="split-wallet"
                            testId="split-wallet-select"
                            ariaLabel="Dompet pembayaran"
                            icon={selectedWallet?.emoji ?? 'card'}
                            label={selectedWallet?.name ?? 'Pilih dompet'}
                            sublabel={selectedWallet ? formatIDR(selectedWallet.balance) : undefined}
                            theme={theme}
                            className="rounded-xl"
                            onClick={() => setActivePicker('wallet')}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={`rounded-2xl p-4 ${subtleBoxClass}`}>
                      <label
                        htmlFor="split-payer-friend-select"
                        className={`mb-2 block text-xs font-bold ${surface.secondaryText}`}
                      >
                        Pilih teman yang menalangi
                      </label>
                      <BottomSelectTrigger
                        id="split-payer-friend-select"
                        testId="split-payer-friend-select"
                        ariaLabel="Pilih teman yang menalangi"
                        icon={<User className="h-4 w-4" />}
                        label={activePayerFriend?.name ?? 'Pilih teman'}
                        theme={theme}
                        className="rounded-xl"
                        onClick={() => setActivePicker('friend')}
                      />
                    </div>
                  )}

                  <div>
                    <p className={`mb-2 text-xs font-bold ${surface.secondaryText}`}>
                      Jatuh tempo pengembalian
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {DUE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setDueDateLabel(preset)}
                          className={`h-9 rounded-full px-3.5 text-xs font-bold transition-colors ${
                            dueDateLabel === preset ? surface.pillActive : surface.pillInactive
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  {/* Top bill summary card */}
                  <div className={`rounded-3xl p-4 ${subtleBoxClass}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`truncate text-base font-extrabold ${surface.primaryText}`}>
                          {title.trim()}
                        </p>
                        <p className={`mt-0.5 font-display text-2xl font-extrabold tabular-nums ${surface.accentTextOnSurface}`}>
                          {formatIDR(calculation.grandTotal)}
                        </p>
                        <p className={`mt-1 text-[11px] tabular-nums ${surface.secondaryText}`}>
                          {mode === 'equal' ? 'Bagi Rata' : 'Atur Per Orang'} · {calculation.shares.length} peserta
                          {hasExtras ? ` · Subtotal ${formatIDR(calculation.baseSubtotal)}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className={`text-xs font-bold ${surface.accentTextOnSurface} hover:underline shrink-0`}
                      >
                        Ubah
                      </button>
                    </div>
                  </div>

                  {/* Participants breakdown */}
                  <div className={`divide-y rounded-3xl px-4 ${surface.divider} ${subtleBoxClass}`}>
                    <div className="flex items-center justify-between py-3">
                      <p className={`text-xs font-bold ${surface.secondaryText}`}>Rincian per orang</p>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className={`text-xs font-bold ${surface.accentTextOnSurface} hover:underline`}
                      >
                        Ubah
                      </button>
                    </div>

                    {calculation.shares.map((s) => (
                      <div key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className={`truncate font-bold ${surface.primaryText}`}>
                            {s.name}
                          </p>
                          <p className={`text-[11px] ${surface.secondaryText}`}>
                            {s.isSelf
                              ? payer === 'self'
                                ? 'Porsi kamu'
                                : `Hutang ke ${activePayerFriend?.name ?? 'Teman'}`
                              : payer === 'self'
                                ? 'Masuk ke Piutang'
                                : 'Porsi teman'}
                          </p>
                        </div>
                        <span className={`font-display font-extrabold tabular-nums ${surface.primaryText}`}>
                          {formatIDR(s.share)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Payer & Wallet details */}
                  <div className={`rounded-3xl p-4 ${subtleBoxClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <WalletIcon className={`h-4 w-4 shrink-0 ${surface.secondaryText}`} />
                        <div className="min-w-0">
                          <p className={`text-[11px] font-semibold ${surface.secondaryText}`}>
                            Pembayaran &amp; Jatuh Tempo
                          </p>
                          <p className={`text-xs font-extrabold leading-snug ${surface.primaryText}`}>
                            {payer === 'self'
                              ? recordWalletExpense
                                ? `Saya bayar (${selectedWallet?.shortName ?? 'Dompet'})`
                                : 'Saya bayar (tanpa potong dompet)'
                              : `${activePayerFriend?.name ?? 'Teman'} bayar dulu`}{' '}
                            · {dueDateLabel}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className={`text-xs font-bold ${surface.accentTextOnSurface} hover:underline shrink-0`}
                      >
                        Ubah
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {stepError && (
                <p role="alert" className="text-xs font-semibold text-[#EF4444]">
                  {stepError}
                </p>
              )}
            </div>

            {/* Footer CTA */}
            <div className="px-5 pt-3 pb-safe shrink-0">
              {step < 4 ? (
                <button
                  type="button"
                  data-testid="split-next-btn"
                  onClick={handleNext}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                >
                  <span>Lanjutkan</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    data-testid="split-copy-btn"
                    onClick={handleCopySummary}
                    className={`flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-colors ${
                      surface.isDarkSheet
                        ? 'border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]'
                        : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 hover:bg-neutral-200/70'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className={`h-4 w-4 ${surface.accentTextOnSurface}`} />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className={`h-4 w-4 ${surface.accentTextOnSurface}`} />
                        <span>Salin WA</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    data-testid="split-save-btn"
                    onClick={handleNext}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Simpan Patungan</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const pickers = (
    <>
      <BottomSelectModal
        isOpen={isOpen && activePicker === 'wallet'}
        title="Pilih Dompet"
        subtitle="Pilih dompet yang dipakai membayar patungan"
        selectedValue={walletId}
        theme={theme}
        testId="split-wallet-picker-modal"
        options={wallets.map((w) => ({
          value: w.id,
          label: w.name,
          sublabel: formatIDR(w.balance),
          icon: w.emoji,
        }))}
        onSelect={(val) => setWalletId(val)}
        onClose={() => setActivePicker(null)}
      />
      <BottomSelectModal
        isOpen={isOpen && activePicker === 'friend'}
        title="Pilih Teman yang Menalangi"
        subtitle="Siapa yang membayar tagihan ini lebih dulu?"
        selectedValue={activePayerFriend?.id ?? ''}
        theme={theme}
        testId="split-friend-picker-modal"
        options={friendsList.map((f) => ({
          value: f.id,
          label: f.name,
          icon: f.name.trim().charAt(0).toUpperCase() || <User className="h-4 w-4" />,
        }))}
        onSelect={(val) => setPayerFriendId(val)}
        onClose={() => setActivePicker(null)}
      />
    </>
  );

  if (typeof document === 'undefined') {
    return (
      <>
        {modal}
        {pickers}
      </>
    );
  }
  return (
    <>
      {createPortal(modal, document.body)}
      {pickers}
    </>
  );
}
