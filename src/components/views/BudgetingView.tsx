import { AlertTriangle, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { AppThemeMode, HomeShortcut, HomeShortcutAction } from '../../types/finance';
import {
  computeBudgetAllocationSegments,
  computeBudgetDailySafe,
} from '../../utils/featureInsights';
import type { CategoryBudgetProgress } from '../../utils/financeModules';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';
import { BalanceText } from '../shared/BalanceText';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';
import { SubScreenSheetModal, SubViewFrame } from './MoreFeatureFrame';

interface BudgetingViewProps {
  monthlyBudget: number;
  categoryProgress: CategoryBudgetProgress[];
  shortcuts: HomeShortcut[];
  theme?: AppThemeMode;
  onBack: () => void;
  onUpdateMonthlyBudget: (limit: number) => void;
  onUpdateCategoryBudget: (categoryId: string, limit: number) => void;
  onTogglePin: (action: HomeShortcutAction, label: string, emoji: string) => void;
}

export function BudgetingView({
  monthlyBudget,
  categoryProgress,
  shortcuts,
  theme = 'dark',
  onBack,
  onUpdateMonthlyBudget,
  onUpdateCategoryBudget,
  onTogglePin,
}: BudgetingViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftAmount, setDraftAmount] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'warning' | 'safe'>('all');
  const [totalModalOpen, setTotalModalOpen] = useState(false);
  const [totalDraft, setTotalDraft] = useState(String(monthlyBudget));
  const [totalError, setTotalError] = useState('');

  const totalSpent = categoryProgress.reduce((s, c) => s + c.spent, 0);
  const totalCategoryCap = categoryProgress.reduce((s, c) => s + c.limit, 0);
  const { remainingTotal, safePerDay, usagePct } = computeBudgetDailySafe(monthlyBudget, totalSpent, 7);

  const safeCount = categoryProgress.filter((c) => c.status === 'safe').length;
  const warnCount = categoryProgress.filter((c) => c.status === 'warning').length;
  const overCount = categoryProgress.filter((c) => c.status === 'over').length;
  const attentionCount = warnCount + overCount;

  const allocationSegments = useMemo(
    () => computeBudgetAllocationSegments(categoryProgress, monthlyBudget),
    [categoryProgress, monthlyBudget]
  );

  const filteredCategories = categoryProgress.filter((c) => {
    if (statusFilter === 'warning') return c.status === 'warning' || c.status === 'over';
    if (statusFilter === 'safe') return c.status === 'safe';
    return true;
  });

  // Semi-circular arc math (radius 52)
  const arcRadius = 52;
  const arcLength = Math.PI * arcRadius;
  const clampedRatio = Math.min(1, Math.max(0, usagePct / 100));
  const arcOffset = arcLength * (1 - clampedRatio);
  const gaugeStroke =
    usagePct >= 100
      ? '#F26D6D'
      : usagePct >= 80
        ? '#FBBF24'
        : 'var(--color-saku-lime)';

  const cardClass = surface.isDarkSheet
    ? 'border-white/[0.08] bg-[#191D13] text-white'
    : 'border-neutral-200/75 bg-white text-neutral-900';

  const inputClass = surface.isDarkSheet
    ? 'border-white/15 bg-white/[0.07] text-white placeholder:text-white/40 focus:border-saku-lime'
    : 'border-neutral-200 bg-[#F4F5F2] text-neutral-900 focus:border-[#0E1109] focus:bg-white';

  return (
    <SubViewFrame
      title="Budgeting"
      pinAction="open_budgeting"
      pinLabel="Budget"
      pinEmoji="compass"
      shortcuts={shortcuts}
      theme={theme}
      onBack={onBack}
      onTogglePin={onTogglePin}
      onHeaderAdd={() => {
        setTotalDraft(String(monthlyBudget));
        setTotalError('');
        setTotalModalOpen(true);
      }}
      headerAddLabel="Ubah batas anggaran bulanan"
      headerAddTestId="budget-edit-total-btn"
      headerAddIcon="pencil"
      hero={
        <div
          className={`relative overflow-hidden rounded-[26px] border p-4 sm:p-5 ${
            surface.isLight
              ? 'border-neutral-200/80 bg-white text-neutral-900 shadow-xs'
              : 'border-white/10 bg-[#151910] text-white'
          }`}
        >
          <SubtleCardMotif variant={1} isLight={surface.isLight} />
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Left: Clean Semi-Circular Gauge + Total Terpakai */}
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative flex h-[74px] w-[118px] shrink-0 items-end justify-center">
                <svg
                  viewBox="0 0 128 76"
                  className="h-full w-full overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d="M 12 66 A 52 52 0 0 1 116 66"
                    fill="none"
                    stroke={surface.isLight ? '#E5E7EB' : 'rgba(255,255,255,0.12)'}
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <motion.path
                    d="M 12 66 A 52 52 0 0 1 116 66"
                    fill="none"
                    stroke={gaugeStroke}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={arcLength}
                    initial={{ strokeDashoffset: arcLength }}
                    animate={{ strokeDashoffset: arcOffset }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
                <div className="absolute bottom-1 text-center">
                  <span className="font-display text-xl font-black leading-none tabular-nums">
                    {usagePct}%
                  </span>
                  <span
                    className={`block text-[10px] font-semibold ${
                      surface.isLight ? 'text-neutral-500' : 'text-white/65'
                    }`}
                  >
                    terpakai
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className={`text-xs font-medium ${surface.topMutedText}`}>
                  Terpakai dari {formatIDR(monthlyBudget)}
                </p>
                <p className="mt-1 font-display text-[26px] sm:text-[32px] font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums">
                  <BalanceText amount={totalSpent} />
                </p>
                <p
                  className={`mt-2 text-xs font-semibold tabular-nums ${
                    remainingTotal < 0 ? 'text-[#F26D6D]' : surface.topAccentText
                  }`}
                >
                  {remainingTotal >= 0
                    ? `Sisa ${formatIDR(remainingTotal)} · ${formatIDR(safePerDay)}/hr`
                    : `Melebihi ${formatIDR(Math.abs(remainingTotal))}`}
                </p>
              </div>
            </div>

            {/* Right: Minimalist Status Counters */}
            <div
              className={`grid grid-cols-3 divide-x border-t pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 ${
                surface.isLight
                  ? 'divide-neutral-200 border-neutral-200'
                  : 'divide-white/10 border-white/10'
              }`}
            >
              <div className="pr-3 sm:px-3.5 text-center sm:text-left">
                <p className={`text-[11px] font-medium ${surface.topMutedText}`}>Aman</p>
                <p className="mt-0.5 font-display text-lg font-extrabold tabular-nums">
                  {safeCount}
                </p>
              </div>
              <div className="px-3 sm:px-3.5 text-center sm:text-left">
                <p className={`text-[11px] font-medium ${surface.topMutedText}`}>Waspada</p>
                <p
                  className={`mt-0.5 font-display text-lg font-extrabold tabular-nums ${
                    warnCount > 0 ? 'text-amber-400' : ''
                  }`}
                >
                  {warnCount}
                </p>
              </div>
              <div className="pl-3 sm:pl-3.5 text-center sm:text-left">
                <p className={`text-[11px] font-medium ${surface.topMutedText}`}>Lebih</p>
                <p
                  className={`mt-0.5 font-display text-lg font-extrabold tabular-nums ${
                    overCount > 0 ? 'text-[#F26D6D]' : ''
                  }`}
                >
                  {overCount}
                </p>
              </div>
            </div>
          </div>
        </div>
      }
    >
      {/* Slim Proportion Strip */}
      {allocationSegments.length > 0 && (
        <div className="pb-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className={`font-bold ${surface.primaryText}`}>Porsi Bulan Ini</span>
            <div className={`flex items-center gap-2.5 truncate text-[11px] ${surface.secondaryText}`}>
              {allocationSegments.slice(0, 3).map((seg) => (
                <span key={seg.categoryId} className="inline-flex items-center gap-1 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span>{seg.label}</span>
                  <span className="font-semibold tabular-nums">{seg.shareOfBudgetPct}%</span>
                </span>
              ))}
            </div>
          </div>
          <div
            className={`mt-2 flex h-2 w-full gap-0.5 overflow-hidden rounded-full ${
              surface.isDarkSheet ? 'bg-white/[0.08]' : 'bg-neutral-100'
            }`}
          >
            {allocationSegments.map((seg) => (
              <div
                key={seg.categoryId}
                title={`${seg.label}: ${formatIDR(seg.spent)}`}
                style={{
                  width: `${seg.shareOfBudgetPct}%`,
                  backgroundColor: seg.color,
                }}
                className="h-full rounded-full transition-all"
              />
            ))}
          </div>
        </div>
      )}

      {/* Clean Underline Tabs + Compact Sync Action */}
      <div
        className={`mb-4 flex items-center justify-between gap-2 border-b ${
          surface.isDarkSheet ? 'border-white/10' : 'border-neutral-200/80'
        }`}
      >
        <div className="flex items-center gap-4">
          {(
            [
              { id: 'all', label: 'Semua', count: categoryProgress.length },
              { id: 'safe', label: 'Aman', count: safeCount },
              { id: 'warning', label: 'Pantau', count: attentionCount },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`relative pb-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? surface.isDarkSheet
                      ? 'text-saku-lime'
                      : 'text-neutral-900'
                    : `${surface.secondaryText} hover:opacity-90`
                }`}
              >
                <span>{tab.label}</span>{' '}
                <span className="opacity-65 tabular-nums">{tab.count}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full ${
                      surface.isDarkSheet ? 'bg-saku-lime' : 'bg-[#0E1109]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {totalCategoryCap !== monthlyBudget && (
          <button
            type="button"
            onClick={() => onUpdateMonthlyBudget(totalCategoryCap)}
            className={`mb-1.5 shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
              surface.isDarkSheet
                ? 'bg-white/[0.08] text-saku-lime hover:bg-white/14'
                : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
            }`}
          >
            Samakan Total
          </button>
        )}
      </div>

      {/* Category Envelope Cards */}
      <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-3.5 lg:space-y-0">
        {filteredCategories.length === 0 ? (
          <div className="lg:col-span-2 py-12 text-center">
            <p className={`text-base font-extrabold ${surface.primaryText}`}>Semua pos kategori aman</p>
            <p className={`mt-1 text-xs ${surface.secondaryText}`}>
              Belum ada kategori yang mendekati atau melebihi batas bulanan.
            </p>
          </div>
        ) : (
          filteredCategories.map((item) => {
            const isEditing = editingId === item.categoryId;
            const remaining = item.limit - item.spent;
            const barColor =
              item.status === 'over'
                ? 'bg-[#F26D6D]'
                : item.status === 'warning'
                  ? 'bg-amber-400'
                  : 'bg-saku-lime';

            const statusMeta =
              item.status === 'over'
                ? {
                    label: 'Melebihi',
                    cls: surface.isDarkSheet ? 'text-rose-400' : 'text-red-600',
                    Icon: AlertTriangle,
                  }
                : item.status === 'warning'
                  ? {
                      label: 'Waspada',
                      cls: surface.isDarkSheet ? 'text-amber-300' : 'text-amber-700',
                      Icon: AlertTriangle,
                    }
                  : {
                      label: 'Aman',
                      cls: surface.isDarkSheet ? 'text-saku-lime' : 'text-emerald-700',
                      Icon: CheckCircle2,
                    };
            const StatusIcon = statusMeta.Icon;

            return (
              <div
                key={item.categoryId}
                data-testid={`budget-card-${item.categoryId}`}
                className={`relative overflow-hidden rounded-[22px] border p-4 transition-colors ${cardClass}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        surface.isDarkSheet ? 'bg-white/[0.08] text-white' : 'bg-[#F4F5F2] text-neutral-800'
                      }`}
                    >
                      <AppIcon icon={item.emoji} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-[15px] font-bold ${surface.primaryText}`}>
                        {item.label}
                      </p>
                      <p className={`mt-0.5 flex items-center gap-1 text-xs ${surface.secondaryText}`}>
                        <span className={`inline-flex items-center gap-1 font-semibold ${statusMeta.cls}`}>
                          <StatusIcon className="h-3 w-3 shrink-0" />
                          <span>{statusMeta.label}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.percent}%</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`font-display text-sm font-extrabold tabular-nums ${
                        remaining < 0
                          ? surface.isDarkSheet
                            ? 'text-rose-400'
                            : 'text-red-600'
                          : surface.primaryText
                      }`}
                    >
                      {remaining >= 0 ? formatIDR(remaining) : `-${formatIDR(Math.abs(remaining))}`}
                    </p>
                    <p className={`text-[11px] tabular-nums ${surface.secondaryText}`}>
                      {remaining >= 0 ? 'tersisa' : 'lebih'}
                    </p>
                  </div>
                </div>

                {/* Slim Progress Bar */}
                <div className="mt-3">
                  <div
                    className={`relative h-1.5 w-full overflow-hidden rounded-full ${
                      surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-100'
                    }`}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, item.percent)}%` }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full rounded-full ${barColor}`}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span className={`tabular-nums ${surface.secondaryText}`}>
                      <strong className={surface.primaryText}>{formatIDR(item.spent)}</strong> /{' '}
                      {formatIDR(item.limit)}
                    </span>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.categoryId);
                          setDraftAmount(String(item.limit));
                        }}
                        className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-bold transition-colors ${
                          surface.isDarkSheet
                            ? 'bg-white/[0.08] text-white hover:bg-white/15'
                            : 'bg-[#F4F5F2] text-neutral-800 hover:bg-neutral-200/80'
                        }`}
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        <span>Atur</span>
                      </button>
                    )}
                  </div>
                </div>

                {isEditing && (
                  <div className={`mt-3 space-y-2.5 border-t pt-3 ${surface.divider}`}>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[-100000, 100000, 250000, 500000].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() =>
                            setDraftAmount(
                              String(Math.max(0, (Number(draftAmount) || 0) + delta))
                            )
                          }
                          className={`h-8 rounded-full px-2 text-[11px] font-bold tabular-nums transition-colors whitespace-nowrap ${
                            surface.isDarkSheet
                              ? 'bg-white/10 text-white hover:bg-white/18'
                              : 'bg-[#F4F5F2] text-neutral-800 hover:bg-neutral-200'
                          }`}
                        >
                          {delta > 0 ? `+${delta / 1000}rb` : `${delta / 1000}rb`}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Batas anggaran ${item.label}`}
                        value={draftAmount}
                        onChange={(e) => setDraftAmount(e.target.value.replace(/\D/g, ''))}
                        className={`h-11 min-w-0 flex-1 rounded-2xl border px-3.5 text-sm font-bold tabular-nums focus:outline-none ${inputClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className={`h-11 shrink-0 rounded-2xl px-3.5 text-xs font-bold whitespace-nowrap ${
                          surface.isDarkSheet
                            ? 'bg-white/10 text-white hover:bg-white/15'
                            : 'bg-[#F4F5F2] text-neutral-700 hover:bg-neutral-200'
                        }`}
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateCategoryBudget(item.categoryId, Number(draftAmount) || 0);
                          setEditingId(null);
                        }}
                        className="h-11 shrink-0 rounded-2xl bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover whitespace-nowrap"
                      >
                        Simpan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Edit Monthly Total Budget Modal */}
      <SubScreenSheetModal
        isOpen={totalModalOpen}
        title="Batas Anggaran Bulanan"
        theme={theme}
        onClose={() => setTotalModalOpen(false)}
      >
        <div className="space-y-4 pb-3">
          <p className={`text-xs ${surface.secondaryText}`}>
            Atur total batas pengeluaran bulanan untuk menghitung batas harian aman di Beranda &amp; Laporan.
          </p>
          <input
            type="text"
            inputMode="numeric"
            aria-label="Batas anggaran bulanan"
            value={totalDraft}
            onChange={(e) => {
              setTotalDraft(e.target.value.replace(/\D/g, ''));
              setTotalError('');
            }}
            placeholder="Nominal batas bulanan"
            className={`h-12 w-full rounded-2xl border px-4 text-base font-extrabold tabular-nums focus:outline-none ${inputClass}`}
          />
          <div className="grid grid-cols-3 gap-2">
            {[3000000, 4500000, 6000000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setTotalDraft(String(preset));
                  setTotalError('');
                }}
                className={`h-10 rounded-full text-xs font-bold tabular-nums ${
                  Number(totalDraft) === preset ? surface.pillActive : surface.pillInactive
                }`}
              >
                {formatIDR(preset)}
              </button>
            ))}
          </div>
          {totalError && (
            <p role="alert" className="text-xs font-semibold text-[#DC2626]">
              {totalError}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              const next = Number(totalDraft) || 0;
              if (next <= 0) {
                triggerHaptic('warning');
                setTotalError('Masukkan batas anggaran bulanan lebih dari Rp 0.');
                return;
              }
              triggerHaptic('success');
              onUpdateMonthlyBudget(next);
              setTotalError('');
              setTotalModalOpen(false);
            }}
            className={`h-12 w-full rounded-full text-sm font-extrabold transition-colors ${
              surface.isDarkSheet
                ? 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
                : 'bg-[#0E1109] text-white hover:bg-neutral-800'
            }`}
          >
            Simpan Batas Bulanan
          </button>
        </div>
      </SubScreenSheetModal>
    </SubViewFrame>
  );
}
