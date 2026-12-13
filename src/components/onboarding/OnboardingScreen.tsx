import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  CreditCard,
  Dumbbell,
  Flame,
  Home,
  Music,
  Plus,
  ShieldPlus,
  Smartphone,
  Sparkles,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { AppSettings, WalletType } from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import {
  buildSetupWizardCommit,
  SETUP_BILL_TEMPLATES,
  SETUP_WALLET_PRESETS,
  type SetupBillDraft,
  type SetupCurrency,
  type SetupLoggingMode,
  type SetupReminderLeadDays,
  type SetupWizardCommitResult,
} from '../../utils/setupWizard';
import { AppIcon } from '../shared/AppIcon';
import { SubtleTopBackdrop } from '../shared/SubtleAccentMotif';

interface OnboardingScreenProps {
  language?: AppSettings['language'];
  initialCurrency?: SetupCurrency;
  isReplay?: boolean;
  onFinishSetup: (result: SetupWizardCommitResult) => void;
  onExploreDemo: () => void;
  onSkip: () => void;
}

type WizardStage = 'intro' | 'step1' | 'step2' | 'step3a' | 'step3b' | 'step4' | 'step5' | 'summary';

const BILL_ICONS: Record<string, typeof Zap> = {
  electricity: Zap,
  internet: Wifi,
  phone: Smartphone,
  rent: Home,
  streaming: Tv,
  music: Music,
  insurance: ShieldPlus,
  gym: Dumbbell,
};

function getProgressSegmentIndex(stage: WizardStage): number {
  switch (stage) {
    case 'step1':
      return 1;
    case 'step2':
      return 2;
    case 'step3a':
    case 'step3b':
      return 3;
    case 'step4':
      return 4;
    case 'step5':
    case 'summary':
      return 5;
    default:
      return 0;
  }
}

function getPreviousStage(stage: WizardStage, hasBills: boolean): WizardStage {
  switch (stage) {
    case 'step1':
      return 'intro';
    case 'step2':
      return 'step1';
    case 'step3a':
      return 'step2';
    case 'step3b':
      return 'step3a';
    case 'step4':
      return hasBills ? 'step3b' : 'step3a';
    case 'step5':
      return 'step4';
    case 'summary':
      return 'step5';
    default:
      return 'intro';
  }
}

export function OnboardingScreen({
  language = 'Indonesia',
  initialCurrency = 'IDR',
  isReplay = false,
  onFinishSetup,
  onExploreDemo,
  onSkip,
}: OnboardingScreenProps) {
  const isEn = language === 'English';

  const [stage, setStage] = useState<WizardStage>('intro');
  const [currency, setCurrency] = useState<SetupCurrency>(initialCurrency);
  const [walletPresetId, setWalletPresetId] = useState<string>('bca');
  const [walletName, setWalletName] = useState<string>('BCA');
  const [walletType, setWalletType] = useState<WalletType>('bank');
  const [walletBalanceText, setWalletBalanceText] = useState<string>('');
  const [selectedBills, setSelectedBills] = useState<SetupBillDraft[]>([]);
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(true);
  const [reminderLeadDays, setReminderLeadDays] = useState<SetupReminderLeadDays>(3);
  const [loggingMode, setLoggingMode] = useState<SetupLoggingMode>('manual');

  const activePreset =
    SETUP_WALLET_PRESETS.find((p) => p.id === walletPresetId) ?? SETUP_WALLET_PRESETS[0];

  const parsedBalance = Math.max(0, Number(walletBalanceText.replace(/\D/g, '')) || 0);

  const previewGradient = useMemo(() => {
    switch (walletPresetId) {
      case 'bca':
        return 'linear-gradient(135deg, #1E5CE6 0%, #0E3496 66%, #071E5E 100%)';
      case 'mandiri':
        return 'linear-gradient(135deg, #F5E293 0%, #D9AC3E 52%, #8F681E 100%)';
      case 'seabank':
        return 'linear-gradient(135deg, #FF7700 0%, #FF5B00 56%, #B82914 100%)';
      case 'jago':
        return 'linear-gradient(135deg, #FFD600 0%, #F59E0B 60%, #B45309 100%)';
      case 'gopay':
        return 'linear-gradient(135deg, #00AED6 0%, #00779C 58%, #003A4F 100%)';
      case 'dana':
        return 'linear-gradient(135deg, #27A5F7 0%, #108EE9 56%, #075985 100%)';
      default:
        return 'linear-gradient(135deg, #27301C 0%, #14170F 100%)';
    }
  }, [walletPresetId]);

  const previewIsDarkText = walletPresetId === 'mandiri' || walletPresetId === 'jago';
  const progressStep = getProgressSegmentIndex(stage);

  const toggleBillTemplate = (templateId: string) => {
    const existing = selectedBills.find((b) => b.templateId === templateId);
    if (existing) {
      setSelectedBills((prev) => prev.filter((b) => b.templateId !== templateId));
      return;
    }
    const tpl = SETUP_BILL_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setSelectedBills((prev) => [
      ...prev,
      {
        templateId: tpl.id,
        title: isEn ? tpl.labelEn : tpl.label,
        emoji: tpl.emoji,
        categoryId: tpl.categoryId,
        dueDay: tpl.defaultDueDay,
        amount: tpl.defaultAmount,
        cardColor: tpl.cardColor,
      },
    ]);
  };

  const updateBillField = (templateId: string, patch: Partial<SetupBillDraft>) => {
    setSelectedBills((prev) =>
      prev.map((item) => (item.templateId === templateId ? { ...item, ...patch } : item))
    );
  };

  const totalMonthlyBills = selectedBills.reduce(
    (sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0),
    0
  );

  const handleCompleteWizard = () => {
    const commit = buildSetupWizardCommit({
      currency,
      walletPresetId,
      walletName: walletName.trim() || activePreset.fullName,
      walletType,
      walletBalance: parsedBalance,
      bills: selectedBills,
      remindersEnabled,
      reminderLeadDays,
      loggingMode,
    });
    onFinishSetup(commit);
  };

  if (stage === 'intro') {
    return (
      <div
        data-testid="onboarding-screen"
        className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#F5F6F3] text-[#11140C]"
      >
        <SubtleTopBackdrop isLight />
        <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-6 pt-safe pb-safe">
          <div className="flex items-center justify-end pt-4">
            <button
              type="button"
              data-testid="onboarding-skip-btn"
              onClick={onSkip}
              className="h-9 rounded-full border border-black/[0.08] bg-white px-4 text-xs font-bold text-[#11140C] shadow-2xs transition-colors hover:bg-[#ECEEE9]"
            >
              {isReplay ? (isEn ? 'Close' : 'Tutup') : isEn ? 'Skip' : 'Lewati'}
            </button>
          </div>

          <div className="my-auto py-4 space-y-7">
            {/* Layered Cards Visual */}
            <div className="relative mx-auto flex h-60 w-full items-center justify-center">
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="absolute top-0 left-2 z-20 flex items-center gap-2 rounded-full border border-black/[0.07] bg-white px-3.5 py-2 text-xs shadow-md"
              >
                <Calendar className="h-3.5 w-3.5 text-[#4C6B00]" />
                <span className="font-bold text-[#11140C]">{isEn ? 'Electricity' : 'Listrik'}</span>
                <span className="text-[#62685B]">
                  {isEn ? 'due in 3 days' : '3 hari lagi'}
                </span>
              </motion.div>

              <div className="relative h-44 w-full max-w-[280px]">
                <motion.div
                  initial={{ rotate: -8, opacity: 0 }}
                  animate={{ rotate: -7, opacity: 0.94 }}
                  transition={{ duration: 0.4 }}
                  className="absolute inset-x-3 top-6 h-32 rounded-[22px] bg-gradient-to-br from-[#FFD233] to-[#D97706] p-4 text-[#1A1300] shadow-lg"
                >
                  <span className="text-[11px] font-black">Bank Jago</span>
                </motion.div>

                <motion.div
                  initial={{ rotate: 7, opacity: 0 }}
                  animate={{ rotate: 6, opacity: 0.96 }}
                  transition={{ duration: 0.4, delay: 0.06 }}
                  className="absolute inset-x-3 top-6 h-32 rounded-[22px] bg-gradient-to-br from-[#00AED6] to-[#005B82] p-4 text-right text-white shadow-lg"
                >
                  <span className="text-[11px] font-black">GoPay</span>
                </motion.div>

                <motion.div
                  initial={{ y: 12, scale: 0.95, opacity: 0 }}
                  animate={{ y: 0, scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="relative z-10 mx-auto mt-3 flex h-36 w-[238px] flex-col justify-between rounded-[22px] border border-white/20 bg-gradient-to-br from-[#1C2A4D] via-[#0F1830] to-[#0A0F1E] p-4 text-white shadow-2xl"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-white/85">BCA Debit</span>
                    <Sparkles className="h-3.5 w-3.5 text-saku-lime" />
                  </div>
                  <div className="flex items-end justify-between">
                    <span className="font-display text-lg font-extrabold tabular-nums">
                      {formatIDR(1250000, { currency })}
                    </span>
                    <span className="rounded-full bg-saku-lime/20 px-2 py-0.5 text-[10px] font-bold text-saku-lime">
                      Aktif
                    </span>
                  </div>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.15 }}
                className="absolute right-2 bottom-1 z-20 flex items-center gap-2 rounded-full border border-black/[0.07] bg-white px-3.5 py-2 text-xs shadow-md"
              >
                <AppIcon icon="food" className="h-3.5 w-3.5 text-[#11140C]" />
                <span className="font-bold text-[#11140C]">{isEn ? 'Lunch' : 'Makan siang'}</span>
                <span className="font-bold text-[#4C6B00] tabular-nums">
                  {formatIDR(45000, { currency })}
                </span>
              </motion.div>
            </div>

            <div className="space-y-2.5 text-left">
              <h1 className="font-display text-[30px] font-extrabold leading-[1.12] tracking-tight text-[#11140C]">
                {isEn
                  ? 'See all your money in one place.'
                  : 'Lihat semua uangmu di satu tempat.'}
              </h1>
              <p className="text-sm leading-relaxed text-[#62685B]">
                {isEn
                  ? 'Wallets, bills, daily spending, and net worth. Set yours up in five quick steps.'
                  : 'Dompet, tagihan rutin, pengeluaran harian, hingga kekayaan bersih. Atur dalam 5 langkah cepat.'}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pb-6">
            <button
              type="button"
              data-testid="setup-start-btn"
              onClick={() => setStage('step1')}
              className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
            >
              {isEn ? 'Set up my wallet' : 'Atur dompet saya'}
            </button>
            <button
              type="button"
              data-testid="setup-demo-btn"
              onClick={onExploreDemo}
              className="flex h-12 w-full items-center justify-center rounded-full border border-black/[0.08] bg-white text-sm font-bold text-[#11140C] shadow-2xs transition-colors hover:bg-[#ECEEE9]"
            >
              {isEn ? 'Look around with demo data' : 'Jelajahi dengan data demo'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="onboarding-wizard"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#F5F6F3] text-[#11140C]"
    >
      <SubtleTopBackdrop isLight />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between pt-safe">
        {/* Top Progress Header */}
        <div className="flex items-center justify-between gap-3 px-5 pt-4">
          <button
            type="button"
            data-testid="setup-back-btn"
            aria-label={isEn ? 'Back' : 'Kembali'}
            onClick={() => setStage(getPreviousStage(stage, selectedBills.length > 0))}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#11140C] shadow-2xs transition-colors hover:bg-[#ECEEE9]"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>

          {/* 5-segment progress bar */}
          <div className="flex flex-1 items-center gap-1.5" aria-label={`Langkah ${progressStep} dari 5`}>
            {[1, 2, 3, 4, 5].map((seg) => (
              <div
                key={seg}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  seg <= progressStep ? 'bg-[#6D9600]' : 'bg-black/[0.12]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            data-testid="setup-skip-btn"
            onClick={onSkip}
            className="h-9 shrink-0 rounded-full px-2.5 text-xs font-bold text-[#62685B] transition-colors hover:text-[#11140C]"
          >
            {isEn ? 'Skip' : 'Lewati'}
          </button>
        </div>

        {/* Live Card Preview Stage */}
        <div className="px-6 py-4 space-y-3">
          <div className="relative mx-auto w-full max-w-[270px]">
            <div
              style={{ backgroundImage: previewGradient }}
              className={`relative flex h-[156px] w-full flex-col justify-between rounded-[22px] p-4 shadow-[0_14px_34px_rgba(17,20,12,0.14)] ring-1 ring-black/[0.08] transition-all duration-300 ${
                previewIsDarkText ? 'text-[#14170F]' : 'text-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold opacity-85">
                  {walletType === 'bank'
                    ? 'Debit'
                    : walletType === 'ewallet'
                      ? 'E-Wallet'
                      : isEn
                        ? 'Cash'
                        : 'Tunai'}
                </span>

                <div className="text-right">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                      previewIsDarkText
                        ? 'bg-black/10 text-[#14170F]'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    {formatIDR(parsedBalance, { currency })}
                  </span>
                  <span className="mt-1 block text-[10px] font-medium opacity-75">
                    {isEn ? 'Balance' : 'Saldo'}
                  </span>
                </div>
              </div>

              <div className="flex items-end justify-between">
                <span className="font-display text-base font-extrabold tracking-tight">
                  {walletName.trim() || (isEn ? 'Your wallet' : 'Dompet kamu')}
                </span>
                {stage !== 'summary' && (
                  <span className="opacity-90" aria-hidden="true">
                    <AppIcon icon={activePreset.emoji} className="h-4.5 w-4.5" />
                  </span>
                )}
              </div>
            </div>

            {stage === 'summary' && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -right-2 -bottom-2 flex h-10 w-10 items-center justify-center rounded-full bg-saku-lime text-[#14170F] shadow-lg ring-4 ring-[#F5F6F3]"
              >
                <Check className="h-5 w-5 stroke-[2.8]" />
              </motion.span>
            )}
          </div>

          {/* Contextual preview bar below the live card */}
          {stage === 'step3a' && (
            <div className="mx-auto w-full max-w-[320px] rounded-2xl border border-dashed border-black/15 bg-white/75 px-3.5 py-2.5 text-center">
              {selectedBills.length === 0 ? (
                <p className="text-xs font-medium text-[#72786B]">
                  {isEn ? 'Bills you pick show up here' : 'Tagihan yang kamu pilih muncul di sini'}
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {selectedBills.map((bill) => (
                    <span
                      key={bill.templateId}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EEF4D4] px-2.5 py-1 text-[11px] font-bold text-[#3D5500]"
                    >
                      <AppIcon icon={bill.emoji} className="h-3.5 w-3.5" />
                      <span>{bill.title}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {stage === 'step4' && (
            <div className="mx-auto flex w-full max-w-[320px] items-center gap-3 rounded-2xl border border-black/[0.06] bg-white px-3.5 py-3 shadow-sm">
              <img
                src="/saku-logo.png"
                alt=""
                className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-black/[0.06]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#11140C]">Saku</span>
                  <span className="text-[10px] font-medium text-[#72786B]">09:00</span>
                </div>
                <p className="truncate text-xs text-[#4F5549]">
                  {selectedBills[0]?.title ?? (isEn ? 'Electricity' : 'Listrik')}{' '}
                  {isEn
                    ? `is due in ${reminderLeadDays} day${reminderLeadDays > 1 ? 's' : ''}.`
                    : `jatuh tempo ${reminderLeadDays} hari lagi.`}
                </p>
              </div>
            </div>
          )}

          {stage === 'step5' && (
            <div className="mx-auto flex w-full max-w-[320px] items-center justify-between rounded-2xl border border-black/[0.06] bg-white px-3.5 py-2.5 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3F4F0] text-[#11140C]">
                  <AppIcon icon="food" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#11140C]">
                    {isEn ? 'Lunch' : 'Makan siang'}
                  </p>
                  <p className="text-[10px] text-[#62685B]">
                    {walletName.trim() || 'Dompet'}
                  </p>
                </div>
              </div>
              <span className="font-display text-xs font-extrabold text-red-600 tabular-nums">
                -{formatIDR(45000, { currency })}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Interactive Sheet */}
        <div className="mt-auto rounded-t-[30px] border-t border-black/[0.05] bg-white px-6 pt-6 pb-safe text-[#11140C] shadow-[0_-10px_30px_rgba(17,20,12,0.06)]">
          <AnimatePresence mode="wait">
            {stage === 'step1' && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-5 pb-6"
              >
                <div>
                  <h2 className="font-display text-[22px] font-extrabold leading-tight text-[#11140C]">
                    {isEn ? 'Which currency do you count in?' : 'Mata uang apa yang kamu pakai?'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#62685B]">
                    {isEn
                      ? 'Totals show in this currency. Change anytime in Settings.'
                      : 'Semua saldo & laporan memakai mata uang ini. Bisa diubah kapan saja di Pengaturan.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'IDR', prefix: 'Rp', label: 'IDR' },
                      { id: 'USD', prefix: '$', label: 'USD' },
                      { id: 'SGD', prefix: 'S$', label: 'SGD' },
                    ] as const
                  ).map((item) => {
                    const active = currency === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`setup-currency-${item.id}`}
                        onClick={() => setCurrency(item.id)}
                        className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-extrabold transition-colors ${
                          active
                            ? 'bg-saku-lime text-[var(--saku-accent-fg)] shadow-2xs'
                            : 'border border-black/[0.08] bg-[#F5F6F3] text-[#11140C] hover:bg-[#ECEEE9]'
                        }`}
                      >
                        <span className="opacity-75">{item.prefix}</span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="setup-step1-next"
                  onClick={() => setStage('step2')}
                  className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                >
                  {isEn ? 'Next' : 'Lanjut'}
                </button>
              </motion.div>
            )}

            {stage === 'step2' && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 pb-6"
              >
                <div>
                  <h2 className="font-display text-[22px] font-extrabold leading-tight text-[#11140C]">
                    {isEn ? 'Add your first wallet' : 'Siapkan dompet pertamamu'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#62685B]">
                    {isEn
                      ? 'Pick a preset or enter any name and current balance.'
                      : 'Pilih bank/e-wallet atau tulis nama dan saldo awalmu.'}
                  </p>
                </div>

                {/* Preset Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {SETUP_WALLET_PRESETS.map((preset) => {
                    const active = walletPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setWalletPresetId(preset.id);
                          setWalletName(preset.shortName);
                          setWalletType(preset.type);
                        }}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors ${
                          active
                            ? 'bg-saku-lime text-[var(--saku-accent-fg)] shadow-2xs'
                            : 'border border-black/[0.08] bg-[#F5F6F3] text-[#11140C] hover:bg-[#ECEEE9]'
                        }`}
                      >
                        <AppIcon icon={preset.emoji} className="h-3.5 w-3.5" />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="setup-wallet-name" className="mb-1 block text-[11px] font-semibold text-[#62685B]">
                      {isEn ? 'Wallet name' : 'Nama dompet'}
                    </label>
                    <input
                      id="setup-wallet-name"
                      type="text"
                      value={walletName}
                      onChange={(e) => setWalletName(e.target.value)}
                      placeholder="BCA / GoPay / Tunai"
                      className="h-11 w-full rounded-2xl border border-black/[0.1] bg-[#F5F6F3] px-3.5 text-sm font-bold text-[#11140C] placeholder:text-[#8E9487] focus:border-[#6D9600] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="setup-wallet-balance" className="mb-1 block text-[11px] font-semibold text-[#62685B]">
                      {isEn ? 'Current balance' : 'Saldo awal'}
                    </label>
                    <input
                      id="setup-wallet-balance"
                      type="text"
                      inputMode="numeric"
                      value={walletBalanceText}
                      onChange={(e) => setWalletBalanceText(e.target.value.replace(/\D/g, ''))}
                      placeholder="300000"
                      className="h-11 w-full rounded-2xl border border-black/[0.1] bg-[#F5F6F3] px-3.5 text-sm font-bold tabular-nums text-[#11140C] placeholder:text-[#8E9487] focus:border-[#6D9600] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="setup-step2-next"
                  onClick={() => setStage('step3a')}
                  className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                >
                  {isEn ? 'Next' : 'Lanjut'}
                </button>
              </motion.div>
            )}

            {stage === 'step3a' && (
              <motion.div
                key="step3a"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 pb-6"
              >
                <div>
                  <h2 className="font-display text-[22px] font-extrabold leading-tight text-[#11140C]">
                    {isEn ? 'What do you pay every month?' : 'Apa yang rutin dibayar tiap bulan?'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#62685B]">
                    {isEn
                      ? 'Pick a few. Saku reminds you before each one.'
                      : 'Pilih beberapa. Saku akan mengingatkan sebelum jatuh tempo.'}
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {SETUP_BILL_TEMPLATES.map((tpl) => {
                    const Icon = BILL_ICONS[tpl.id] ?? Zap;
                    const active = selectedBills.some((b) => b.templateId === tpl.id);
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`setup-bill-${tpl.id}`}
                        onClick={() => toggleBillTemplate(tpl.id)}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-3 text-center transition-colors ${
                          active
                            ? 'border-[#6D9600] bg-[#EEF4D4] text-[#354B00]'
                            : 'border-transparent bg-[#F5F6F3] text-[#11140C] hover:bg-[#ECEEE9]'
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                        <span className="truncate w-full text-[11px] font-bold">
                          {isEn ? tpl.labelEn : tpl.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    data-testid="setup-step3a-next"
                    disabled={selectedBills.length === 0}
                    onClick={() => setStage('step3b')}
                    className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98] disabled:bg-[#E4E6E0] disabled:text-[#989E91] disabled:shadow-none"
                  >
                    {selectedBills.length > 0
                      ? isEn
                        ? `Add ${selectedBills.length} bill${selectedBills.length > 1 ? 's' : ''}`
                        : `Atur ${selectedBills.length} tagihan`
                      : isEn
                        ? 'Add bills'
                        : 'Tambah tagihan'}
                  </button>
                  <button
                    type="button"
                    data-testid="setup-skip-bills-btn"
                    onClick={() => {
                      setSelectedBills([]);
                      setStage('step4');
                    }}
                    className="flex h-10 w-full items-center justify-center text-xs font-bold text-[#62685B] hover:text-[#11140C]"
                  >
                    {isEn ? 'Skip bills' : 'Lewati tagihan'}
                  </button>
                </div>
              </motion.div>
            )}

            {stage === 'step3b' && (
              <motion.div
                key="step3b"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 pb-6"
              >
                <div>
                  <h2 className="font-display text-[22px] font-extrabold leading-tight text-[#11140C]">
                    {isEn ? 'How much is each one?' : 'Berapa perkiraan tiap tagihan?'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#62685B]">
                    {isEn
                      ? "Roughly is fine. Set the day it's due."
                      : 'Perkiraan saja tidak masalah. Atur juga tanggal jatuh temponya.'}
                  </p>
                </div>

                <div className="max-h-52 space-y-2.5 overflow-y-auto pr-0.5">
                  {selectedBills.map((bill) => (
                    <div
                      key={bill.templateId}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border border-black/[0.06] bg-[#F5F6F3] px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#11140C] shadow-2xs">
                          <AppIcon icon={bill.emoji} className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#11140C]">{bill.title}</p>
                          <label className="mt-0.5 flex items-center gap-1 text-[11px] text-[#62685B]">
                            <span>{isEn ? 'Due' : 'Tgl'}</span>
                            <select
                              value={bill.dueDay}
                              onChange={(e) =>
                                updateBillField(bill.templateId, { dueDay: Number(e.target.value) })
                              }
                              className="rounded-md border border-black/[0.08] bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#11140C] focus:outline-none"
                            >
                              {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                                <option key={day} value={day} className="bg-white text-[#11140C]">
                                  {day}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>

                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Nominal ${bill.title}`}
                        value={bill.amount > 0 ? String(bill.amount) : ''}
                        onChange={(e) => {
                          const num = Number(e.target.value.replace(/\D/g, '')) || 0;
                          updateBillField(bill.templateId, { amount: num });
                        }}
                        className="h-9 w-28 shrink-0 rounded-xl border border-black/[0.08] bg-white px-2.5 text-right text-xs font-extrabold tabular-nums text-[#11140C] focus:border-[#6D9600] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="setup-step3b-next"
                  onClick={() => setStage('step4')}
                  className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                >
                  {isEn ? 'Next' : 'Lanjut'}
                </button>
              </motion.div>
            )}

            {stage === 'step4' && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 pb-6"
              >
                <div>
                  <h2 className="font-display text-[22px] font-extrabold leading-tight text-[#11140C]">
                    {isEn ? 'When should we remind you?' : 'Kapan kami harus mengingatkan?'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#62685B]">
                    {isEn
                      ? 'One reminder before each bill is due.'
                      : 'Satu pengingat otomatis sebelum setiap tagihan jatuh tempo.'}
                  </p>
                </div>

                <div className="space-y-2">
                  {(
                    [
                      { days: 1, label: isEn ? 'The day before' : 'H-1 (sehari sebelumnya)' },
                      { days: 3, label: isEn ? '3 days before' : '3 hari sebelumnya' },
                      { days: 7, label: isEn ? 'A week before' : '1 minggu sebelumnya' },
                    ] as const
                  ).map((opt) => {
                    const selected = reminderLeadDays === opt.days;
                    return (
                      <button
                        key={opt.days}
                        type="button"
                        data-testid={`setup-reminder-${opt.days}`}
                        onClick={() => setReminderLeadDays(opt.days)}
                        className={`flex h-12 w-full items-center gap-3 rounded-2xl border px-4 text-left text-xs font-bold transition-colors ${
                          selected
                            ? 'border-[#6D9600] bg-[#EEF4D4] text-[#11140C]'
                            : 'border-black/[0.06] bg-[#F5F6F3] text-[#11140C] hover:bg-[#ECEEE9]'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-[#6D9600] bg-saku-lime text-[#14170F]'
                              : 'border-black/25 bg-white'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    data-testid="setup-enable-reminders-btn"
                    onClick={() => {
                      setRemindersEnabled(true);
                      setStage('step5');
                    }}
                    className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                  >
                    {isEn ? 'Turn on reminders' : 'Aktifkan pengingat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRemindersEnabled(false);
                      setStage('step5');
                    }}
                    className="flex h-10 w-full items-center justify-center text-xs font-bold text-[#62685B] hover:text-[#11140C]"
                  >
                    {isEn ? 'Not now' : 'Nanti saja'}
                  </button>
                </div>
              </motion.div>
            )}

            {stage === 'step5' && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 pb-6"
              >
                <div>
                  <h2 className="font-display text-[22px] font-extrabold leading-tight text-[#11140C]">
                    {isEn ? 'How do you want to log spending?' : 'Bagaimana kamu ingin mencatat?'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#62685B]">
                    {isEn
                      ? 'You can switch anytime in Settings.'
                      : 'Cara ini selalu bisa diubah kapan saja di Pengaturan.'}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    data-testid="setup-logging-manual"
                    onClick={() => setLoggingMode('manual')}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                      loggingMode === 'manual'
                        ? 'border-[#6D9600] bg-[#EEF4D4]'
                        : 'border-black/[0.06] bg-[#F5F6F3] hover:bg-[#ECEEE9]'
                    }`}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#4C6B00] shadow-2xs">
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#11140C]">
                        {isEn ? "I'll add them manually & Kira AI" : 'Catat sendiri & Kira AI'}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#62685B]">
                        {isEn
                          ? 'Tap + to log fast, scan receipts, or speak naturally.'
                          : 'Ketuk + untuk catat cepat, foto struk, atau lewat suara.'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="setup-logging-smart"
                    onClick={() => setLoggingMode('smart_shortcuts')}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                      loggingMode === 'smart_shortcuts'
                        ? 'border-[#6D9600] bg-[#EEF4D4]'
                        : 'border-black/[0.06] bg-[#F5F6F3] hover:bg-[#ECEEE9]'
                    }`}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#4C6B00] shadow-2xs">
                      <Flame className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-[#11140C]">
                        {isEn ? 'Manual + Auto recurring & shortcuts' : 'Manual + Auto tagihan rutin'}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#62685B]">
                        {isEn
                          ? 'Automatically mark monthly bills on due dates plus 1-tap home shortcuts.'
                          : 'Tagihan rutin dicatat otomatis sesuai jadwal ditambah pintasan cepat.'}
                      </p>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="setup-step5-next"
                  onClick={() => setStage('summary')}
                  className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                >
                  {isEn ? 'Continue' : 'Lanjutkan'}
                </button>
              </motion.div>
            )}

            {stage === 'summary' && (
              <motion.div
                key="summary"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4 pb-6"
              >
                <div>
                  <h2 className="font-display text-[22px] font-extrabold leading-tight text-[#11140C]">
                    {isEn ? "You're all set" : 'Semua sudah siap'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#62685B]">
                    {isEn
                      ? 'Change any of this later in Settings.'
                      : 'Semua ini bisa diubah kapan saja di Pengaturan.'}
                  </p>
                </div>

                <div className="divide-y divide-black/[0.06] rounded-2xl border border-black/[0.06] bg-[#F5F6F3] px-4">
                  <div className="flex items-center justify-between gap-3 py-3 text-xs">
                    <span className="flex items-center gap-2.5 text-[#4F5549]">
                      <CreditCard className="h-4 w-4 text-[#4C6B00]" />
                      <span className="font-semibold">{walletName.trim() || activePreset.shortName}</span>
                    </span>
                    <span className="font-extrabold tabular-nums text-[#11140C]">
                      {formatIDR(parsedBalance, { currency })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-3 text-xs">
                    <span className="flex items-center gap-2.5 text-[#4F5549]">
                      <Calendar className="h-4 w-4 text-[#4C6B00]" />
                      <span className="font-semibold">
                        {selectedBills.length > 0
                          ? isEn
                            ? `${selectedBills.length} bills a month`
                            : `${selectedBills.length} tagihan per bulan`
                          : isEn
                            ? 'Recurring bills'
                            : 'Tagihan rutin'}
                      </span>
                    </span>
                    <span className="font-extrabold tabular-nums text-[#11140C]">
                      {selectedBills.length > 0
                        ? formatIDR(totalMonthlyBills, { currency })
                        : isEn
                          ? 'None yet'
                          : 'Belum ada'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-3 text-xs">
                    <span className="flex items-center gap-2.5 text-[#4F5549]">
                      <Bell className="h-4 w-4 text-[#4C6B00]" />
                      <span className="font-semibold">{isEn ? 'Reminders' : 'Pengingat'}</span>
                    </span>
                    <span className="font-extrabold text-[#11140C]">
                      {remindersEnabled
                        ? isEn
                          ? `${reminderLeadDays} day${reminderLeadDays > 1 ? 's' : ''} before`
                          : reminderLeadDays === 1
                            ? 'H-1 sebelumnya'
                            : `${reminderLeadDays} hari sebelumnya`
                        : isEn
                          ? 'Off'
                          : 'Nonaktif'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-3 text-xs">
                    <span className="flex items-center gap-2.5 text-[#4F5549]">
                      <Plus className="h-4 w-4 text-[#4C6B00]" />
                      <span className="font-semibold">{isEn ? 'Logging' : 'Pencatatan'}</span>
                    </span>
                    <span className="font-extrabold text-[#11140C]">
                      {loggingMode === 'manual'
                        ? isEn
                          ? 'By hand & Kira AI'
                          : 'Manual & Kira AI'
                        : isEn
                          ? 'Manual + Auto bills'
                          : 'Manual + Auto rutin'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="setup-finish-btn"
                  onClick={handleCompleteWizard}
                  className="flex h-13 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
                >
                  {isEn ? 'Open my Wallet' : 'Buka Dompet Saya'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
