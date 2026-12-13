import { useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  AppThemeMode,
  DebtRecord,
  MonthlySummary,
  RecurringItem,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../../types/finance';
import type { CategoryBudgetProgress } from '../../utils/financeModules';
import { formatIDR } from '../../utils/formatters';
import { buildHomeInsightsData, formatDueCountdownLabel } from '../../utils/homeInsights';
import { getTranslations } from '../../utils/i18n';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';

interface InsightCarouselProps {
  summary: MonthlySummary;
  transactions?: Transaction[];
  wallets?: Wallet[];
  recurringItems?: RecurringItem[];
  categoryBudgetProgress?: CategoryBudgetProgress[];
  savingsGoals?: SavingsGoal[];
  debts?: DebtRecord[];
  isBalanceHidden: boolean;
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  onSelectAnalytics: () => void;
  onSelectBudgeting?: () => void;
  onSelectSubscriptions?: () => void;
  onSelectTargets?: () => void;
  onSelectDebts?: () => void;
  onSelectWallets: () => void;
}

const TOTAL_CARDS = 7;

export function InsightCarousel({
  summary,
  transactions = [],
  wallets = [],
  recurringItems = [],
  categoryBudgetProgress = [],
  savingsGoals = [],
  debts = [],
  isBalanceHidden,
  theme = 'duotone',
  language = 'Indonesia',
  onSelectAnalytics,
  onSelectBudgeting,
  onSelectSubscriptions,
  onSelectTargets,
  onSelectDebts,
  onSelectWallets,
}: InsightCarouselProps) {
  const surface = getThemeSurfaceTokens(theme);
  const isLight = surface.isLight;
  const dotsUseLightSurface = isLight;
  const t = getTranslations(language).home;
  const isEn = language === 'English';

  const scrollRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const insights = useMemo(
    () =>
      buildHomeInsightsData({
        summary,
        transactions,
        wallets,
        recurringItems,
        categoryBudgetProgress,
        savingsGoals,
        debts,
      }),
    [summary, transactions, wallets, recurringItems, categoryBudgetProgress, savingsGoals, debts]
  );

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollLeft = el.scrollLeft;
    let closestIdx = 0;
    let minDist = Number.POSITIVE_INFINITY;
    const containerPadding = 20;

    cardRefs.current.forEach((cardEl, idx) => {
      if (!cardEl) return;
      const targetLeft = Math.max(0, cardEl.offsetLeft - containerPadding);
      const dist = Math.abs(scrollLeft - targetLeft);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });

    setActiveIndex(closestIdx);
  };

  const scrollToCard = (idx: number) => {
    const el = scrollRef.current;
    const cardEl = cardRefs.current[idx];
    if (!el || !cardEl) return;
    const targetLeft = Math.max(0, cardEl.offsetLeft - 20);
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setActiveIndex(idx);
  };

  const mask = (text: string) => (isBalanceHidden ? '••••••' : text);

  const cardSurfaceClass = surface.cardInteractive;
  const mutedLabelClass = isLight ? 'text-neutral-500' : 'text-white/70';
  const subtextClass = isLight ? 'text-neutral-500' : 'text-white/60';
  const accentTextClass = isLight
    ? 'text-[var(--saku-accent-light-ink)]'
    : 'text-saku-lime';

  const mobileCardSizing =
    'relative overflow-hidden w-[calc(100vw-68px)] min-w-[260px] max-w-[324px] lg:w-auto lg:min-w-0 lg:max-w-none min-h-[126px] shrink-0 snap-start rounded-[22px] p-4 text-left flex flex-col justify-between transition-colors focus-visible:outline-2 focus-visible:outline-saku-lime';

  const nextBill = insights.bills.nextItem;
  const featuredGoal = insights.goals.featuredGoal;
  const tightestCat = insights.budget.tightestCategory;

  return (
    <section
      aria-label={isEn ? 'Financial overview' : 'Ringkasan keuangan'}
      className="relative pt-2 pb-3"
    >
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        data-testid="home-insight-carousel"
        className="relative z-10 no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pt-0.5 pb-3 lg:grid lg:grid-cols-2 lg:overflow-visible lg:pt-0 lg:pb-0"
      >
        {/* Card 1: Monthly Expense Overview -> Laporan */}
        <button
          ref={(el) => {
            cardRefs.current[0] = el;
          }}
          type="button"
          onClick={onSelectAnalytics}
          data-testid="insight-card-expense"
          className={`${mobileCardSizing} ${cardSurfaceClass}`}
        >
          <SubtleCardMotif variant={0} isLight={isLight} />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[13px] font-medium truncate ${mutedLabelClass}`}>
                {t.spendingThisMonth}
              </span>
              <div className="flex -space-x-1.5 shrink-0" aria-hidden="true">
                {(insights.topExpenseCategories.emojis.length > 0
                  ? insights.topExpenseCategories.emojis
                  : ['food', 'coffee']
                ).map((emoji, idx) => (
                  <span
                    key={`${emoji}-${idx}`}
                    className={`flex h-6 w-6 items-center justify-center rounded-full ${
                      isLight ? 'bg-neutral-100 text-neutral-700' : 'bg-white/12 text-white/90'
                    }`}
                  >
                    <AppIcon icon={emoji} className="h-3.5 w-3.5" strokeWidth={2.1} />
                  </span>
                ))}
                {insights.topExpenseCategories.extraCount > 0 && (
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                      isLight
                        ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                        : 'bg-saku-lime/20 text-saku-lime'
                    }`}
                  >
                    +{insights.topExpenseCategories.extraCount}
                  </span>
                )}
              </div>
            </div>

            <p className="mt-2 text-[23px] font-extrabold tracking-tight tabular-nums whitespace-nowrap">
              {mask(formatIDR(summary.monthlyExpense))}
            </p>

            <p className={`mt-2 text-xs truncate ${subtextClass}`}>
              {insights.budget.isOverBudget
                ? isEn
                  ? 'Exceeded monthly budget limit'
                  : 'Melebihi batas anggaran bulan ini'
                : `${isEn ? 'of' : 'dari'} ${mask(formatIDR(summary.monthlyBudget))} · ${t.safeLabel} ${mask(
                    formatIDR(summary.dailySafeSpend)
                  )}${t.perDay}`}
            </p>
          </div>
        </button>

        {/* Card 2: Upcoming Bills & Installments (Cicilan & Tagihan Mendekati) -> Rutin & Tagihan */}
        <button
          ref={(el) => {
            cardRefs.current[1] = el;
          }}
          type="button"
          onClick={onSelectSubscriptions ?? onSelectAnalytics}
          data-testid="insight-card-bills"
          className={`${mobileCardSizing} ${cardSurfaceClass}`}
        >
          <SubtleCardMotif variant={1} isLight={isLight} />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[13px] font-medium truncate ${mutedLabelClass}`}>
                {isEn ? 'Upcoming Bills & EMI' : 'Cicilan & Tagihan'}
              </span>
              {nextBill ? (
                <span
                  className={`text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${
                    nextBill.daysUntilDue <= 1
                      ? 'text-[#F26D6D]'
                      : nextBill.daysUntilDue <= 3
                        ? 'text-[#F59E0B]'
                        : accentTextClass
                  }`}
                >
                  {formatDueCountdownLabel(nextBill.daysUntilDue, language)}
                </span>
              ) : (
                <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${subtextClass}`}>
                  {isEn ? 'All clear' : 'Aman'}
                </span>
              )}
            </div>

            <p className="mt-2 text-[23px] font-extrabold tracking-tight tabular-nums whitespace-nowrap">
              {nextBill ? mask(formatIDR(nextBill.amount)) : mask(formatIDR(0))}
            </p>

            <p className={`mt-2 text-xs truncate ${subtextClass}`}>
              {nextBill ? (
                <span className="inline-flex items-center gap-1.5">
                  <AppIcon icon={nextBill.emoji} fallback="repeat" className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {nextBill.title}
                    {nextBill.installmentProgressLabel
                      ? ` (${nextBill.installmentProgressLabel})`
                      : ''}
                  {' · '}
                  {insights.bills.activeCount > 1
                    ? `+${insights.bills.activeCount - 1} ${isEn ? 'other' : 'lainnya'}`
                    : nextBill.walletName}
                  </span>
                </span>
              ) : isEn ? (
                'No active recurring bills this month'
              ) : (
                'Belum ada cicilan atau tagihan rutin aktif'
              )}
            </p>
          </div>
        </button>

        {/* Card 3: Budget Progress + Tightest Category -> Budgeting */}
        <button
          ref={(el) => {
            cardRefs.current[2] = el;
          }}
          type="button"
          onClick={onSelectBudgeting ?? onSelectAnalytics}
          data-testid="insight-card-budget"
          className={`${mobileCardSizing} ${cardSurfaceClass}`}
        >
          <SubtleCardMotif variant={2} isLight={isLight} />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[13px] font-medium truncate ${mutedLabelClass}`}>
                {t.remainingBudget}
              </span>
              <span
                className={`text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${
                  insights.budget.budgetRatio >= 90 ? 'text-[#F26D6D]' : accentTextClass
                }`}
              >
                {insights.budget.budgetRatio}% {t.usedPercent}
              </span>
            </div>

            <p className="mt-2 text-[23px] font-extrabold tracking-tight tabular-nums whitespace-nowrap">
              {mask(formatIDR(insights.budget.remainingBudget))}
            </p>

            <div className="mt-2 space-y-1.5">
              <div
                className={`h-1.5 w-full overflow-hidden rounded-full ${
                  isLight ? 'bg-neutral-200' : 'bg-white/12'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    insights.budget.budgetRatio >= 90 ? 'bg-[#F26D6D]' : 'bg-saku-lime'
                  }`}
                  style={{ width: `${insights.budget.budgetRatio}%` }}
                />
              </div>
              {tightestCat && (
                <p className={`flex items-center gap-1 text-[11px] truncate tabular-nums ${subtextClass}`}>
                  <span>{isEn ? 'Top:' : 'Terpakai:'}</span>
                  <AppIcon icon={tightestCat.emoji} className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tightestCat.label} ({tightestCat.percent}%)</span>
                </p>
              )}
            </div>
          </div>
        </button>

        {/* Card 4: Monthly Cashflow & Saving Rate -> Laporan */}
        <button
          ref={(el) => {
            cardRefs.current[3] = el;
          }}
          type="button"
          onClick={onSelectAnalytics}
          data-testid="insight-card-cashflow"
          className={`${mobileCardSizing} ${cardSurfaceClass}`}
        >
          <SubtleCardMotif variant={3} isLight={isLight} />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[13px] font-medium truncate ${mutedLabelClass}`}>
                {t.cashflowThisMonth}
              </span>
              <span
                className={`text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                  insights.cashflow.net >= 0 ? 'text-[#16A34A]' : 'text-[#F26D6D]'
                }`}
              >
                {insights.cashflow.net >= 0
                  ? `${t.surplus} · ${insights.cashflow.savingRatePercent}%`
                  : t.deficit}
              </span>
            </div>

            <p className="mt-2 text-[23px] font-extrabold tracking-tight tabular-nums whitespace-nowrap">
              {mask(formatIDR(insights.cashflow.net, { showSign: true }))}
            </p>

            <p className={`mt-2 text-xs truncate tabular-nums ${subtextClass}`}>
              {t.inLabel} {mask(formatIDR(summary.monthlyIncome))} · {t.outLabel}{' '}
              {mask(formatIDR(summary.monthlyExpense))}
            </p>
          </div>
        </button>

        {/* Card 5: Savings Goals Progress -> Target Tabungan */}
        <button
          ref={(el) => {
            cardRefs.current[4] = el;
          }}
          type="button"
          onClick={onSelectTargets ?? onSelectAnalytics}
          data-testid="insight-card-goals"
          className={`${mobileCardSizing} ${cardSurfaceClass}`}
        >
          <SubtleCardMotif variant={0} isLight={isLight} />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[13px] font-medium truncate ${mutedLabelClass}`}>
                {isEn ? 'Savings Goal' : 'Target Tabungan'}
              </span>
              <span className={`text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${accentTextClass}`}>
                {featuredGoal
                  ? `${featuredGoal.percent}%`
                  : `${insights.goals.totalGoalsCount} ${isEn ? 'goals' : 'target'}`}
              </span>
            </div>

            <p className="mt-2 text-[23px] font-extrabold tracking-tight tabular-nums whitespace-nowrap">
              {featuredGoal
                ? mask(formatIDR(featuredGoal.currentAmount))
                : mask(formatIDR(insights.goals.totalSaved))}
            </p>

            {featuredGoal ? (
              <div className="mt-2 space-y-1.5">
                <div
                  className={`h-1.5 w-full overflow-hidden rounded-full ${
                    isLight ? 'bg-neutral-200' : 'bg-white/12'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-saku-lime transition-all duration-300"
                    style={{ width: `${featuredGoal.percent}%` }}
                  />
                </div>
                <p className={`flex items-center gap-1 text-[11px] truncate tabular-nums ${subtextClass}`}>
                  <AppIcon icon={featuredGoal.emoji} fallback="target" className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {featuredGoal.title} · {isEn ? 'Left' : 'Kurang'}{' '}
                    {mask(formatIDR(featuredGoal.remainingAmount))}
                  </span>
                </p>
              </div>
            ) : (
              <p className={`mt-2 text-xs truncate ${subtextClass}`}>
                {isEn ? 'Set a target to track savings' : 'Atur target tabungan impianmu'}
              </p>
            )}
          </div>
        </button>

        {/* Card 6: Debts & Receivables -> Hutang & Piutang */}
        <button
          ref={(el) => {
            cardRefs.current[5] = el;
          }}
          type="button"
          onClick={onSelectDebts ?? onSelectWallets}
          data-testid="insight-card-debts"
          className={`${mobileCardSizing} ${cardSurfaceClass}`}
        >
          <SubtleCardMotif variant={1} isLight={isLight} />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[13px] font-medium truncate ${mutedLabelClass}`}>
                {isEn ? 'Debts & Receivables' : 'Hutang & Piutang'}
              </span>
              <span
                className={`text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                  insights.debts.activeCount === 0
                    ? 'text-[#16A34A]'
                    : insights.debts.netBalance < 0
                      ? 'text-[#F26D6D]'
                      : accentTextClass
                }`}
              >
                {insights.debts.activeCount > 0
                  ? `${insights.debts.activeCount} ${isEn ? 'active' : 'aktif'}`
                  : isEn
                    ? 'Settled'
                    : 'Lunas'}
              </span>
            </div>

            <p className="mt-2 text-[23px] font-extrabold tracking-tight tabular-nums whitespace-nowrap">
              {mask(formatIDR(insights.debts.netBalance, { showSign: insights.debts.netBalance !== 0 }))}
            </p>

            <p className={`mt-2 text-xs truncate tabular-nums ${subtextClass}`}>
              {insights.debts.activeCount > 0
                ? `${isEn ? 'Receivable' : 'Piutang'} ${mask(
                    formatIDR(insights.debts.totalPiutang)
                  )} · ${isEn ? 'Debt' : 'Hutang'} ${mask(formatIDR(insights.debts.totalHutang))}`
                : isEn
                  ? 'No active debts or receivables'
                  : 'Tidak ada hutang atau piutang aktif'}
            </p>
          </div>
        </button>

        {/* Card 7: Active Wallets & Net Worth -> Dompet */}
        <button
          ref={(el) => {
            cardRefs.current[6] = el;
          }}
          type="button"
          onClick={onSelectWallets}
          data-testid="insight-card-wallets"
          className={`${mobileCardSizing} lg:col-span-2 ${cardSurfaceClass}`}
        >
          <SubtleCardMotif variant={2} isLight={isLight} />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[13px] font-medium truncate ${mutedLabelClass}`}>
                {t.walletsAndBills}
              </span>
              <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${accentTextClass}`}>
                {insights.wallets.walletCount || 5} {t.walletsLabel}
              </span>
            </div>

            <p className="mt-2 text-[23px] font-extrabold tracking-tight tabular-nums whitespace-nowrap">
              {mask(formatIDR(summary.netWorth))}
            </p>

            <p className={`mt-2 text-xs truncate tabular-nums ${subtextClass}`}>
              {insights.creditCards.count > 0 && insights.creditCards.totalDebt > 0
                ? insights.creditCards.nextDue
                  ? `${isEn ? 'CC Bill' : 'Tagihan CC'} ${mask(
                      formatIDR(insights.creditCards.totalDebt)
                    )} · ${insights.creditCards.nextDue.shortName} (${formatDueCountdownLabel(
                      insights.creditCards.nextDue.daysUntilDue,
                      language
                    )})`
                  : `${isEn ? 'CC Bill' : 'Tagihan CC'} ${mask(
                      formatIDR(insights.creditCards.totalDebt)
                    )}`
                : insights.wallets.topWalletSharePercent > 0
                  ? `${isEn ? 'Top:' : 'Utama:'} ${insights.wallets.topWalletName} (${
                      insights.wallets.topWalletSharePercent
                    }%) · ${insights.bills.activeCount} ${
                      isEn ? 'active bills' : 'tagihan aktif'
                    }`
                  : insights.bills.activeCount > 0
                    ? `${insights.bills.activeCount} ${t.activeBillsSuffix}`
                    : isEn
                      ? 'Across bank, e-wallet & cash'
                      : 'Tersebar di bank, e-wallet & tunai'}
            </p>
          </div>
        </button>
      </div>

      {/* Pagination Dots */}
      <div
        className="relative z-10 flex lg:hidden items-center justify-center gap-1.5"
        role="tablist"
        aria-label={isEn ? 'Select summary card' : 'Pilih kartu ringkasan'}
      >
        {Array.from({ length: TOTAL_CARDS }, (_, dotIdx) => (
          <button
            key={dotIdx}
            type="button"
            role="tab"
            aria-selected={activeIndex === dotIdx}
            aria-label={`${isEn ? 'Summary card' : 'Kartu ringkasan'} ${dotIdx + 1}`}
            onClick={() => scrollToCard(dotIdx)}
            className={`h-1.5 rounded-full transition-all duration-200 ${
              activeIndex === dotIdx
                ? dotsUseLightSurface
                  ? 'w-4 bg-[#0E1109]'
                  : 'w-4 bg-saku-lime'
                : dotsUseLightSurface
                  ? 'w-1.5 bg-neutral-300 hover:bg-neutral-400'
                  : 'w-1.5 bg-white/25 hover:bg-white/40'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
