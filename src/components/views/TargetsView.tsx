import { CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { NewGoalInput } from '../../hooks/usePrototypeFinance';
import type {
  AppThemeMode,
  HomeShortcut,
  HomeShortcutAction,
  SavingsGoal,
  Wallet,
} from '../../types/finance';
import { computeGoalInsights } from '../../utils/featureInsights';
import { formatIDR } from '../../utils/formatters';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { TargetWizardModal } from '../modals/TargetWizardModal';
import { AppIcon } from '../shared/AppIcon';
import { BalanceText } from '../shared/BalanceText';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';
import { SubViewFrame } from './MoreFeatureFrame';

interface TargetsViewProps {
  goals: SavingsGoal[];
  wallets: Wallet[];
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  onBack: () => void;
  onAddGoal: (input: NewGoalInput) => void;
  onContribute: (goalId: string, amount: number, walletId?: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onTogglePin: (action: HomeShortcutAction, label: string, emoji: string) => void;
}

export function TargetsView({
  goals,
  wallets,
  shortcuts,
  theme = 'dark',
  onBack,
  onAddGoal,
  onContribute,
  onDeleteGoal,
  onTogglePin,
}: TargetsViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [showWizard, setShowWizard] = useState(false);
  const [selectedWalletId, setSelectedWalletId] = useState(wallets[0]?.id ?? '');
  const [customGoalId, setCustomGoalId] = useState<string | null>(null);
  const [customAmountText, setCustomAmountText] = useState('');
  const [customError, setCustomError] = useState('');
  const [savedNoticeGoalId, setSavedNoticeGoalId] = useState<string | null>(null);

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  const completedCount = goals.filter((g) => g.currentAmount >= g.targetAmount).length;

  const activeWallet = wallets.find((w) => w.id === selectedWalletId) ?? wallets[0];

  const heroRingRadius = 35;
  const heroRingCirc = 2 * Math.PI * heroRingRadius;
  const heroRingOffset = heroRingCirc * (1 - overallPct / 100);

  const cardClass = surface.isDarkSheet
    ? 'border-white/[0.08] bg-[#181C12] text-white'
    : 'border-neutral-200/80 bg-white text-neutral-900 shadow-2xs';

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  const handleDeposit = (goalId: string, amount: number) => {
    if (amount <= 0) return;
    onContribute(goalId, amount, selectedWalletId);
    setSavedNoticeGoalId(goalId);
    window.setTimeout(() => setSavedNoticeGoalId((prev) => (prev === goalId ? null : prev)), 1800);
  };

  return (
    <SubViewFrame
      title="Target Tabungan"
      pinAction="open_targets"
      pinLabel="Target"
      pinEmoji="target"
      shortcuts={shortcuts}
      theme={theme}
      onBack={onBack}
      onTogglePin={onTogglePin}
      onHeaderAdd={() => setShowWizard(true)}
      headerAddLabel="Buat target tabungan baru"
      headerAddTestId="toggle-add-goal"
      hero={
        <div
          className={`relative overflow-hidden rounded-[26px] border p-4 sm:p-5 ${
            surface.isLight
              ? 'border-neutral-200/80 bg-white text-neutral-900 shadow-sm'
              : 'border-white/10 bg-[#151910] text-white'
          }`}
        >
          <SubtleCardMotif variant={2} isLight={surface.isLight} />
          <div className="relative z-10 flex items-center gap-4">
            {/* Circular SVG Ring */}
            <div className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center">
              <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle
                  cx="44"
                  cy="44"
                  r={heroRingRadius}
                  fill="none"
                  stroke={surface.isLight ? '#E5E7EB' : 'rgba(255,255,255,0.12)'}
                  strokeWidth="8"
                />
                <motion.circle
                  cx="44"
                  cy="44"
                  r={heroRingRadius}
                  fill="none"
                  stroke="var(--color-saku-lime)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={heroRingCirc}
                  initial={{ strokeDashoffset: heroRingCirc }}
                  animate={{ strokeDashoffset: heroRingOffset }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-lg font-black leading-none tabular-nums">
                  {overallPct}%
                </span>
                <span className={`mt-0.5 text-[9px] font-semibold uppercase tracking-wider ${surface.topMutedText}`}>
                  Tercapai
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <p className={`text-xs font-medium ${surface.topMutedText}`}>
                Terkumpul · {goals.length} target {completedCount > 0 ? `(${completedCount} tercapai)` : ''}
              </p>
              <p className="mt-1 font-display text-[26px] sm:text-[32px] font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums">
                <BalanceText amount={totalSaved} />
              </p>
              <div className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums ${surface.topMutedText}`}>
                <span>Total {formatIDR(totalTarget)}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold ${surface.topAccentText}`}>
                  Kurang {formatIDR(Math.max(0, totalTarget - totalSaved))}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
    >
      {/* Shared Source Wallet Strip for Clean Card Actions */}
      {goals.length > 0 && wallets.length > 0 && (
        <div className="pb-4">
          <div className="flex items-center justify-between gap-2 pb-2">
            <span className={`text-xs font-bold ${surface.primaryText}`}>
              Setor cepat dari dompet
            </span>
            {activeWallet && (
              <span className={`text-xs font-semibold tabular-nums ${surface.secondaryText}`}>
                Saldo {formatIDR(activeWallet.balance)}
              </span>
            )}
          </div>
          <div
            role="group"
            aria-label="Pilih dompet sumber setoran"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            {wallets.map((w) => {
              const selected = w.id === selectedWalletId;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWalletId(w.id)}
                  aria-pressed={selected}
                  className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    selected
                      ? surface.pillActive
                      : surface.isDarkSheet
                        ? 'bg-white/[0.07] text-white/80 hover:bg-white/12'
                        : 'bg-[#F4F5F2] text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  <AppIcon icon={w.emoji} fallback="card" className="h-3.5 w-3.5 shrink-0" />
                  <span>{w.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {goals.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
              surface.isDarkSheet ? 'bg-saku-lime/20 text-saku-lime' : 'bg-[#ECFCCB] text-[#3F6212]'
            }`}
          >
            <AppIcon icon="target" className="h-7 w-7" />
          </div>
          <p className={`mt-4 text-base font-extrabold ${surface.primaryText}`}>Belum ada target tabungan</p>
          <p className={`mt-1 max-w-xs text-xs leading-relaxed ${surface.secondaryText}`}>
            Buat target pertamamu untuk dana darurat, gadget, atau liburan.
          </p>
          <button
            type="button"
            onClick={() => setShowWizard(true)}
            className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-full bg-saku-lime px-5 text-sm font-bold text-[var(--saku-accent-fg)]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah target</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3.5 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {goals.map((goal) => {
            const insight = computeGoalInsights(goal);
            const isCustomOpen = customGoalId === goal.id;
            const rawAccent = goal.accentColor;
            const safeGoalAccent =
              !surface.isDarkSheet && rawAccent === '#D2FC2B'
                ? 'var(--saku-accent-light-ink)'
                : rawAccent || (surface.isDarkSheet ? 'var(--color-saku-lime)' : '#0E1109');
            const ringAccent = insight.isReached ? '#10B981' : safeGoalAccent;
            const ringR = 24;
            const ringC = 2 * Math.PI * ringR;
            const ringOff = ringC * (1 - insight.percent / 100);

            return (
              <div
                key={goal.id}
                data-testid={`goal-card-${goal.id}`}
                className={`rounded-[22px] border p-4 sm:p-5 ${cardClass}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Goal Ring Avatar */}
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                        <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90" aria-hidden="true">
                          <circle
                            cx="28"
                            cy="28"
                            r={ringR}
                            fill="none"
                            stroke={surface.isDarkSheet ? 'rgba(255,255,255,0.1)' : '#E5E7EB'}
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="28"
                            cy="28"
                            r={ringR}
                            fill="none"
                            stroke={ringAccent}
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={ringC}
                            strokeDashoffset={ringOff}
                          />
                        </svg>
                        <span className={`absolute ${surface.primaryText}`} aria-hidden="true">
                          <AppIcon icon={goal.emoji} fallback="target" className="h-5 w-5" />
                        </span>
                      </div>

                      <div className="min-w-0">
                        <h3 className={`truncate text-base font-extrabold ${surface.primaryText}`}>
                          {goal.title}
                        </h3>
                        <p className={`mt-0.5 text-xs ${surface.secondaryText}`}>
                          Target {goal.deadlineLabel}
                          {insight.suggestedMonthlySave ? (
                            <>
                              {' '}
                              ·{' '}
                              <span className="tabular-nums">
                                ~{formatIDR(insight.suggestedMonthlySave)}/bln
                              </span>
                            </>
                          ) : null}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`Hapus target ${goal.title}`}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                        surface.isDarkSheet
                          ? 'text-white/45 hover:bg-red-500/15 hover:text-red-400'
                          : 'text-neutral-400 hover:bg-red-50 hover:text-red-600'
                      }`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Bold Saved Amount vs Target */}
                  <div className="mt-4 flex items-end justify-between gap-2">
                    <div>
                      <p className={`font-display text-2xl font-extrabold leading-none tabular-nums ${surface.primaryText}`}>
                        <BalanceText amount={goal.currentAmount} />
                      </p>
                      <p className={`mt-1.5 text-xs tabular-nums ${surface.secondaryText}`}>
                        dari {formatIDR(goal.targetAmount)}
                        <span aria-hidden="true"> · </span>
                        {insight.isReached ? (
                          <span className={`font-bold ${surface.accentTextOnSurface}`}>
                            Target tercapai
                          </span>
                        ) : (
                          <span>kurang {formatIDR(insight.remainingAmount)}</span>
                        )}
                      </p>
                    </div>

                    <span
                      className={`font-display text-xl font-black tabular-nums ${
                        insight.isReached ? surface.accentTextOnSurface : surface.primaryText
                      }`}
                    >
                      {insight.percent}%
                    </span>
                  </div>

                  {/* Slim Progress Track */}
                  <div
                    className={`mt-3 h-1.5 w-full overflow-hidden rounded-full ${
                      surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-100'
                    }`}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${insight.percent}%` }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: ringAccent }}
                    />
                  </div>

                  {savedNoticeGoalId === goal.id && (
                    <p className={`mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold ${surface.accentTextOnSurface}`}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Setoran dari {activeWallet?.shortName ?? 'dompet'} berhasil!</span>
                    </p>
                  )}

                  {/* Quick Deposit Buttons */}
                  <div className={`mt-4 grid grid-cols-4 gap-1.5 border-t pt-3.5 ${surface.divider}`}>
                    {[50000, 100000, 500000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleDeposit(goal.id, amt)}
                        className="h-11 rounded-full bg-saku-lime px-1.5 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95 hover:bg-saku-lime-hover whitespace-nowrap tabular-nums"
                      >
                        +{amt / 1000}rb
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomGoalId(isCustomOpen ? null : goal.id);
                        setCustomAmountText('');
                        setCustomError('');
                      }}
                      className={`inline-flex h-11 items-center justify-center gap-1 rounded-full px-1.5 text-xs font-bold whitespace-nowrap ${surface.pillInactive}`}
                    >
                      <Sparkles className="h-3 w-3 shrink-0" />
                      <span>{isCustomOpen ? 'Tutup' : 'Nominal'}</span>
                    </button>
                  </div>

                  {isCustomOpen && (
                    <div className={`mt-3 space-y-2 border-t pt-3 ${surface.divider}`}>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`Nominal setor kustom untuk ${goal.title}`}
                          value={customAmountText}
                          onChange={(e) => {
                            setCustomAmountText(e.target.value.replace(/\D/g, ''));
                            setCustomError('');
                          }}
                          placeholder="Masukkan nominal setor (Rp)"
                          className={`min-w-0 h-11 flex-1 rounded-2xl border px-3.5 text-sm font-bold tabular-nums focus:outline-none ${inputClass}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = Number(customAmountText) || 0;
                            if (val <= 0) {
                              setCustomError('Masukkan nominal setor lebih dari Rp 0.');
                              return;
                            }
                            handleDeposit(goal.id, val);
                            setCustomError('');
                            setCustomGoalId(null);
                            setCustomAmountText('');
                          }}
                          className="h-11 shrink-0 rounded-2xl bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
                        >
                          Setor
                        </button>
                      </div>
                      {customError && (
                        <p role="alert" className="text-[11px] font-semibold text-[#DC2626]">
                          {customError}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4-Step Create Target Wizard */}
      <TargetWizardModal
        isOpen={showWizard}
        wallets={wallets}
        theme={theme}
        onClose={() => setShowWizard(false)}
        onCreateGoal={onAddGoal}
      />
    </SubViewFrame>
  );
}
