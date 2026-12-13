import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Sparkles,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { NewGoalInput } from '../../hooks/usePrototypeFinance';
import type { AppThemeMode, Wallet } from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { ICON_KEY_LABELS, TARGET_ICON_KEYS } from '../../utils/iconRegistry';
import { AppIcon } from '../shared/AppIcon';

interface TargetWizardModalProps {
  isOpen: boolean;
  wallets: Wallet[];
  theme?: AppThemeMode;
  onClose: () => void;
  onCreateGoal: (input: NewGoalInput) => void;
}

const TARGET_PRESETS = [
  { title: 'Dana Darurat', emoji: 'shield', amount: 15000000, months: 12, color: '#22C55E' },
  { title: 'Liburan Jepang', emoji: 'plane', amount: 25000000, months: 18, color: '#0EA5E9' },
  { title: 'Laptop / Gadget', emoji: 'laptop', amount: 18000000, months: 10, color: '#8B5CF6' },
  { title: 'DP Rumah', emoji: 'home', amount: 100000000, months: 36, color: '#F59E0B' },
  { title: 'Kendaraan Baru', emoji: 'car', amount: 45000000, months: 24, color: '#EC4899' },
  { title: 'Pendidikan', emoji: 'grad', amount: 20000000, months: 12, color: '#D2FC2B' },
];

const AMOUNT_CHIPS = [
  { label: '5 jt', value: 5000000 },
  { label: '10 jt', value: 10000000 },
  { label: '25 jt', value: 25000000 },
  { label: '50 jt', value: 50000000 },
  { label: '100 jt', value: 100000000 },
];

const ACCENT_OPTIONS = [
  { color: '#D2FC2B', label: 'Lime' },
  { color: '#22C55E', label: 'Hijau' },
  { color: '#0EA5E9', label: 'Biru' },
  { color: '#8B5CF6', label: 'Ungu' },
  { color: '#F59E0B', label: 'Oranye' },
  { color: '#EC4899', label: 'Pink' },
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function computeDeadlineFromMonths(monthsFromNow: number): string {
  const base = new Date();
  base.setMonth(base.getMonth() + monthsFromNow);
  const m = MONTHS_SHORT_ID[base.getMonth()] ?? 'Des';
  return `${m} ${base.getFullYear()}`;
}

export function TargetWizardModal({
  isOpen,
  wallets,
  theme = 'dark',
  onClose,
  onCreateGoal,
}: TargetWizardModalProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1
  const [emoji, setEmoji] = useState('target');
  const [title, setTitle] = useState('');

  // Step 2
  const [targetAmountText, setTargetAmountText] = useState('10000000');
  const [noDeadline, setNoDeadline] = useState(false);
  const [durationMonths, setDurationMonths] = useState(12);

  // Step 3
  const [selectedWalletId, setSelectedWalletId] = useState(wallets[0]?.id ?? '');
  const [initialAmountText, setInitialAmountText] = useState('');
  const [accentColor, setAccentColor] = useState('#D2FC2B');

  const [stepError, setStepError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setEmoji('target');
    setTitle('');
    setTargetAmountText('10000000');
    setNoDeadline(false);
    setDurationMonths(12);
    setSelectedWalletId(wallets[0]?.id ?? '');
    setInitialAmountText('');
    setAccentColor('#D2FC2B');
    setStepError('');
  }, [isOpen, wallets]);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const targetAmount = Number(targetAmountText.replace(/\D/g, '')) || 0;
  const initialAmount = Number(initialAmountText.replace(/\D/g, '')) || 0;
  const remainingNeeded = Math.max(0, targetAmount - initialAmount);

  const deadlineLabel = useMemo(() => {
    if (noDeadline) return 'Fleksibel';
    return computeDeadlineFromMonths(durationMonths);
  }, [noDeadline, durationMonths]);

  const monthlyEstimate = useMemo(() => {
    if (noDeadline || durationMonths <= 0 || remainingNeeded <= 0) return 0;
    return Math.ceil(remainingNeeded / durationMonths);
  }, [noDeadline, durationMonths, remainingNeeded]);

  const selectedWallet = wallets.find((w) => w.id === selectedWalletId);

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  const subtleBoxClass = surface.isDarkSheet
    ? 'border border-white/10 bg-white/[0.04]'
    : 'border border-neutral-200/80 bg-[#F7F8F5]';

  const handleNext = () => {
    setStepError('');
    if (step === 1) {
      if (!title.trim()) {
        setStepError('Masukkan nama target tabungan terlebih dahulu.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (targetAmount <= 0) {
        setStepError('Nominal target harus lebih dari Rp 0.');
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (initialAmount > targetAmount) {
        setStepError('Saldo awal tidak boleh melebihi nominal target.');
        return;
      }
      setStep(4);
      return;
    }

    onCreateGoal({
      title: title.trim(),
      emoji,
      targetAmount,
      currentAmount: initialAmount,
      deadlineLabel,
      accentColor,
    });
    onClose();
  };

  const stepTitles: Record<1 | 2 | 3 | 4, string> = {
    1: 'Apa target tabunganmu?',
    2: 'Berapa & kapan tercapai?',
    3: 'Modal awal & tampilan',
    4: 'Ringkasan target',
  };

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Wizard Buat Target Tabungan"
          data-testid="target-wizard-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 380 }}
            className={`relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
              surface.isDarkSheet
                ? 'bg-[#171A12] text-white border border-white/10'
                : 'bg-white text-neutral-900'
            }`}
          >
            {/* Header + 4-step progress */}
            <div className="px-5 pt-4 pb-3 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStepError('');
                    if (step > 1) {
                      triggerHaptic('tap');
                      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                    } else {
                      handleDismiss();
                    }
                  }}
                  aria-label={step > 1 ? 'Langkah sebelumnya' : 'Tutup wizard target'}
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${surface.iconCircle}`}
                >
                  {step > 1 ? <ArrowLeft className="h-4.5 w-4.5" /> : <X className="h-4.5 w-4.5" />}
                </button>

                <div className="text-center min-w-0">
                  <p className={`text-[11px] font-bold uppercase tracking-wider ${surface.secondaryText}`}>
                    Langkah {step} dari 4
                  </p>
                  <h2 className={`truncate font-display text-base font-extrabold ${surface.primaryText}`}>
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

            {/* Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2 space-y-4">
              {step === 1 && (
                <>
                  <div>
                    <p className={`mb-2 text-xs font-bold ${surface.secondaryText}`}>
                      Pilih cepat template populer
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {TARGET_PRESETS.map((preset) => {
                        const selected = title === preset.title && emoji === preset.emoji;
                        return (
                          <button
                            key={preset.title}
                            type="button"
                            onClick={() => {
                              setTitle(preset.title);
                              setEmoji(preset.emoji);
                              setTargetAmountText(String(preset.amount));
                              setDurationMonths(preset.months);
                              setAccentColor(preset.color);
                              setNoDeadline(false);
                              setStepError('');
                            }}
                            className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-all ${
                              selected
                                ? 'border-saku-lime bg-saku-lime/15'
                                : surface.isDarkSheet
                                  ? 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                                  : 'border-neutral-200 bg-[#F7F8F5] hover:bg-neutral-100'
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/5 text-current">
                              <AppIcon icon={preset.emoji} fallback="target" className="h-4.5 w-4.5" />
                            </span>
                            <div className="min-w-0">
                              <p className={`truncate text-xs font-extrabold ${surface.primaryText}`}>
                                {preset.title}
                              </p>
                              <p className={`truncate text-[11px] tabular-nums ${surface.secondaryText}`}>
                                {formatIDR(preset.amount)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className={`mb-2 text-xs font-bold ${surface.secondaryText}`}>Ikon target</p>
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                      {TARGET_ICON_KEYS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setEmoji(em)}
                          aria-label={`Pilih ikon ${ICON_KEY_LABELS[em] ?? em}`}
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            emoji === em
                              ? 'bg-[#0E1109] text-saku-lime ring-2 ring-saku-lime'
                              : surface.isDarkSheet
                                ? 'bg-white/10 text-white/85 hover:bg-white/15'
                                : 'bg-[#F4F5F2] text-neutral-800 hover:bg-neutral-200'
                          }`}
                        >
                          <AppIcon icon={em} className="h-4.5 w-4.5" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="target-wizard-title"
                      className={`mb-1.5 block text-xs font-bold ${surface.secondaryText}`}
                    >
                      Nama target
                    </label>
                    <input
                      id="target-wizard-title"
                      data-testid="target-wizard-title-input"
                      type="text"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        setStepError('');
                      }}
                      placeholder="Mis. Dana Darurat 6 Bulan"
                      className={`h-12 w-full rounded-2xl border px-3.5 text-sm font-semibold focus:outline-none ${inputClass}`}
                    />
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <div>
                    <label
                      htmlFor="target-wizard-amount"
                      className={`mb-1.5 block text-xs font-bold ${surface.secondaryText}`}
                    >
                      Nominal target (Rp)
                    </label>
                    <input
                      id="target-wizard-amount"
                      data-testid="target-wizard-amount-input"
                      type="text"
                      inputMode="numeric"
                      value={targetAmountText}
                      onChange={(e) => {
                        setTargetAmountText(e.target.value.replace(/\D/g, ''));
                        setStepError('');
                      }}
                      placeholder="10000000"
                      className={`h-12 w-full rounded-2xl border px-3.5 font-display text-lg font-extrabold tabular-nums focus:outline-none ${inputClass}`}
                    />
                    <p className={`mt-1.5 text-xs font-bold tabular-nums ${surface.secondaryText}`}>
                      {targetAmount > 0 ? formatIDR(targetAmount) : 'Rp 0'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {AMOUNT_CHIPS.map((chip) => {
                      const active = targetAmount === chip.value;
                      return (
                        <button
                          key={chip.value}
                          type="button"
                          onClick={() => {
                            setTargetAmountText(String(chip.value));
                            setStepError('');
                          }}
                          className={`h-9 rounded-full px-3.5 text-xs font-bold transition-colors ${
                            active ? surface.pillActive : surface.pillInactive
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className={`rounded-2xl p-4 space-y-3.5 ${subtleBoxClass}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Calendar className={`h-4 w-4 ${surface.accentTextOnSurface}`} />
                        <div>
                          <p className={`text-xs font-extrabold ${surface.primaryText}`}>
                            Tanpa tenggat waktu
                          </p>
                          <p className={`text-[11px] ${surface.secondaryText}`}>
                            Nabung santai sesuai kemampuan
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={noDeadline}
                        aria-label="Tanpa tenggat waktu"
                        onClick={() => setNoDeadline((v) => !v)}
                        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                          noDeadline
                            ? 'bg-saku-lime'
                            : surface.isDarkSheet
                              ? 'bg-white/15'
                              : 'bg-neutral-300'
                        }`}
                      >
                        <span
                          className={`absolute top-1 left-1 h-5 w-5 rounded-full transition-transform ${
                            noDeadline ? 'translate-x-5 bg-[#0E1109]' : 'translate-x-0 bg-white'
                          }`}
                        />
                      </button>
                    </div>

                    {!noDeadline && (
                      <div className="space-y-2.5 pt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-bold ${surface.secondaryText}`}>Jangka waktu</span>
                          <span className={`font-extrabold tabular-nums ${surface.primaryText}`}>
                            {durationMonths} bulan ({deadlineLabel})
                          </span>
                        </div>
                        <input
                          type="range"
                          min={3}
                          max={60}
                          step={1}
                          aria-label="Durasi target dalam bulan"
                          data-testid="target-wizard-duration-slider"
                          value={durationMonths}
                          onChange={(e) => setDurationMonths(Number(e.target.value))}
                          style={{ accentColor: 'var(--color-saku-lime)' }}
                          className="w-full cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] font-semibold opacity-60 tabular-nums">
                          <span>3 bln</span>
                          <span>12 bln</span>
                          <span>36 bln</span>
                          <span>60 bln</span>
                        </div>

                        {monthlyEstimate > 0 && (
                          <div
                            data-testid="target-wizard-monthly-estimate"
                            className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${
                              surface.isDarkSheet ? 'bg-saku-lime/15' : 'bg-neutral-100'
                            }`}
                          >
                            <span className={`text-xs font-semibold ${surface.primaryText}`}>
                              Perkiraan nabung rutin
                            </span>
                            <span className={`text-sm font-extrabold tabular-nums ${surface.accentTextOnSurface}`}>
                              {formatIDR(monthlyEstimate)}/bln
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div>
                    <label
                      htmlFor="target-wizard-initial"
                      className={`mb-1.5 block text-xs font-bold ${surface.secondaryText}`}
                    >
                      Saldo terkumpul awal (opsional)
                    </label>
                    <input
                      id="target-wizard-initial"
                      type="text"
                      inputMode="numeric"
                      value={initialAmountText}
                      onChange={(e) => {
                        setInitialAmountText(e.target.value.replace(/\D/g, ''));
                        setStepError('');
                      }}
                      placeholder="0 (kosongkan jika mulai dari Rp 0)"
                      className={`h-12 w-full rounded-2xl border px-3.5 text-sm font-bold tabular-nums focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div>
                    <p className={`mb-2 text-xs font-bold ${surface.secondaryText}`}>
                      Sumber dompet utama rencana tabungan
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {wallets.map((w) => {
                        const active = selectedWalletId === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => setSelectedWalletId(w.id)}
                            className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-saku-lime bg-saku-lime/15'
                                : surface.isDarkSheet
                                  ? 'border-white/10 bg-white/[0.04]'
                                  : 'border-neutral-200 bg-[#F7F8F5]'
                            }`}
                          >
                            <AppIcon icon={w.emoji} fallback="card" className="h-4 w-4 shrink-0" />
                            <span className={`truncate text-xs font-bold ${surface.primaryText}`}>
                              {w.shortName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className={`mb-2 text-xs font-bold ${surface.secondaryText}`}>
                      Warna aksen progress bar
                    </p>
                    <div className="grid grid-cols-6 gap-2">
                      {ACCENT_OPTIONS.map((opt) => {
                        const active = accentColor === opt.color;
                        return (
                          <button
                            key={opt.color}
                            type="button"
                            aria-label={`Pilih warna ${opt.label}`}
                            onClick={() => setAccentColor(opt.color)}
                            className={`flex h-10 items-center justify-center rounded-xl border transition-transform ${
                              active ? 'scale-105 border-white ring-2 ring-saku-lime' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: opt.color }}
                          >
                            {active && <Check className="h-4 w-4 text-[#0E1109] stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <div className={`rounded-3xl p-4 ${subtleBoxClass}`}>
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: `${accentColor}25` }}
                      >
                        <AppIcon icon={emoji} fallback="target" className="h-6 w-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-base font-extrabold ${surface.primaryText}`}>
                          {title.trim()}
                        </p>
                        <p className={`text-xs ${surface.secondaryText}`}>
                          Target {deadlineLabel}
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

                  <div className={`divide-y rounded-3xl px-4 ${surface.divider} ${subtleBoxClass}`}>
                    <div className="flex items-center justify-between py-3">
                      <div>
                        <p className={`text-[11px] font-semibold ${surface.secondaryText}`}>Nominal Target</p>
                        <p className={`text-sm font-extrabold tabular-nums ${surface.primaryText}`}>
                          {formatIDR(targetAmount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className={`text-xs font-bold ${surface.accentTextOnSurface} hover:underline`}
                      >
                        Ubah
                      </button>
                    </div>

                    <div className="flex items-center justify-between py-3">
                      <div>
                        <p className={`text-[11px] font-semibold ${surface.secondaryText}`}>
                          Setoran Bulanan Ideal
                        </p>
                        <p className={`text-sm font-extrabold tabular-nums ${surface.primaryText}`}>
                          {noDeadline
                            ? 'Fleksibel tanpa tenggat'
                            : `${formatIDR(monthlyEstimate)}/bln (${durationMonths} bln)`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className={`text-xs font-bold ${surface.accentTextOnSurface} hover:underline`}
                      >
                        Ubah
                      </button>
                    </div>

                    <div className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <WalletIcon className={`h-4 w-4 shrink-0 ${surface.secondaryText}`} />
                        <div className="min-w-0">
                          <p className={`text-[11px] font-semibold ${surface.secondaryText}`}>
                            Saldo Awal &amp; Dompet
                          </p>
                          <p className={`truncate text-sm font-extrabold tabular-nums ${surface.primaryText}`}>
                            {formatIDR(initialAmount)} · {selectedWallet?.shortName ?? 'Utama'}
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
              <button
                type="button"
                data-testid="target-wizard-next-btn"
                onClick={handleNext}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
              >
                {step < 4 ? (
                  <>
                    <span>Lanjutkan</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Buat Target Tabungan</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}
