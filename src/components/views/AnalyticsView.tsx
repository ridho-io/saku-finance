import { Loader2, Share2, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { CATEGORIES } from '../../data/mockFinance';
import { fetchForecastAiInsight } from '../../services/sakuAi';
import type {
  AppSettings,
  AppThemeMode,
  MonthlySummary,
  RecurringItem,
  Transaction,
} from '../../types/finance';
import {
  buildHistoricalMonthsFromTransactions,
  computeSmartBudgetForecast,
} from '../../utils/budgetForecast';
import {
  getDaysInMonth,
  getLocalCurrentMonthKey,
  getLocalMonthName,
} from '../../utils/datePicker';
import { computeCategoryDonutSegments } from '../../utils/featureInsights';
import { formatIDR } from '../../utils/formatters';
import { getTranslations } from '../../utils/i18n';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { formatMonthKeyLabel } from '../../utils/transactionFilters';
import { AppIcon } from '../shared/AppIcon';
import { BalanceText } from '../shared/BalanceText';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';

interface AnalyticsViewProps {
  header?: ReactNode;
  summary: MonthlySummary;
  transactions: Transaction[];
  recurringItems?: RecurringItem[];
  isBalanceHidden: boolean;
  theme?: AppThemeMode;
  language?: AppSettings['language'];
  onUpdateBudget: (nextLimit: number) => void;
  onOpenSavvy?: (initialPrompt?: string) => void;
  onOpenShareReport?: () => void;
}

export function AnalyticsView({
  header,
  summary,
  transactions,
  recurringItems = [],
  isBalanceHidden,
  theme = 'dark',
  language = 'Indonesia',
  onUpdateBudget,
  onOpenSavvy,
  onOpenShareReport,
}: AnalyticsViewProps) {
  const surface = getThemeSurfaceTokens(theme);
  const t = getTranslations(language);
  const isLightTheme = surface.isLight;
  const isEn = language === 'English';
  const now = useMemo(() => new Date(), []);
  const currentMonthKey = getLocalCurrentMonthKey(now);
  const currentMonthShort = getLocalMonthName(now.getMonth(), language, true);
  const currentMonthFull = getLocalMonthName(now.getMonth(), language, false);
  const currentMonthKeyLabel = formatMonthKeyLabel(currentMonthKey, true);

  const [subTab, setSubTab] = useState<'summary' | 'categories' | 'budget'>('summary');
  const [selectedBarMonth, setSelectedBarMonth] = useState<string>(currentMonthShort);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [customBudgetInput, setCustomBudgetInput] = useState<string>(String(summary.monthlyBudget));
  const [budgetError, setBudgetError] = useState<string>('');

  const currentMonthTransactions = useMemo(
    () => transactions.filter((tx) => tx.dateISO.startsWith(currentMonthKey)),
    [transactions, currentMonthKey]
  );

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of currentMonthTransactions) {
      if (tx.type !== 'expense' || !tx.includeInReport) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }

    return CATEGORIES.filter((c) => c.type === 'expense')
      .map((cat) => ({
        ...cat,
        spent: map.get(cat.id) ?? 0,
      }))
      .sort((a, b) => b.spent - a.spent);
  }, [currentMonthTransactions]);

  const historicalMonths = useMemo(
    () => buildHistoricalMonthsFromTransactions(transactions, 5, now, language),
    [transactions, now, language]
  );

  const historicalRangeLabel =
    historicalMonths.length >= 2
      ? `${historicalMonths[0].month}–${historicalMonths[historicalMonths.length - 1].month}`
      : historicalMonths[0]?.month ?? currentMonthShort;

  const monthlyBars = [
    ...historicalMonths.map((h) => ({ month: h.month, income: h.income, expense: h.expense })),
    { month: currentMonthShort, income: summary.monthlyIncome, expense: summary.monthlyExpense },
  ];

  const forecast = useMemo(
    () =>
      computeSmartBudgetForecast({
        summary,
        transactions: currentMonthTransactions,
        historicalMonths,
        recurringItems,
        currentDayOfMonth: now.getDate(),
        totalDaysInMonth: getDaysInMonth(now.getFullYear(), now.getMonth()),
      }),
    [summary, currentMonthTransactions, historicalMonths, recurringItems, now]
  );

  const maxBarValue = Math.max(1, ...monthlyBars.flatMap((b) => [b.income, b.expense]));
  const mask = (v: string) => (isBalanceHidden ? 'Rp ••••••' : v);
  const netFlow = summary.monthlyIncome - summary.monthlyExpense;

  const donutSegments = useMemo(
    () =>
      computeCategoryDonutSegments(
        categoryTotals.map((c) => ({ id: c.id, label: c.label, emoji: c.emoji, spent: c.spent })),
        summary.monthlyExpense,
        44
      ),
    [categoryTotals, summary.monthlyExpense]
  );

  const activeMonthlyBar =
    monthlyBars.find((b) => b.month === selectedBarMonth) ?? monthlyBars[monthlyBars.length - 1];
  const activeBarNet = activeMonthlyBar.income - activeMonthlyBar.expense;

  // Build SVG coordinates for Smart Budget Forecast trajectory
  const svgChart = useMemo(() => {
    const W = 320;
    const H = 104;
    const padX = 12;
    const padY = 12;
    const innerW = W - padX * 2;
    const innerH = H - padY * 2;

    const maxY = Math.max(
      1,
      forecast.monthlyBudget,
      forecast.projectedTotalExpense,
      forecast.actualSpent
    );

    const toX = (day: number) =>
      padX + ((day - 1) / Math.max(1, forecast.totalDaysInMonth - 1)) * innerW;
    const toY = (val: number) => padY + innerH - (Math.max(0, val) / maxY) * innerH;
    const baseY = padY + innerH;

    const budgetLineY = toY(forecast.monthlyBudget);

    const actualCoords = forecast.chartPoints
      .filter((p) => p.actualCumulative !== null)
      .map((p) => ({
        x: toX(p.day),
        y: toY(p.actualCumulative ?? 0),
      }));

    const actualPts = actualCoords
      .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' ');

    const actualAreaPts =
      actualCoords.length > 0
        ? [
            `${actualCoords[0].x.toFixed(1)},${baseY.toFixed(1)}`,
            ...actualCoords.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`),
            `${actualCoords[actualCoords.length - 1].x.toFixed(1)},${baseY.toFixed(1)}`,
          ].join(' ')
        : '';

    const todayIdx = forecast.chartPoints.findIndex((p) => p.label === 'Hari ini');
    const projectedSlice =
      todayIdx >= 0 ? forecast.chartPoints.slice(todayIdx) : forecast.chartPoints;
    const projectedPts = projectedSlice
      .map((p) => `${toX(p.day).toFixed(1)},${toY(p.projectedCumulative).toFixed(1)}`)
      .join(' ');

    const lastActual = forecast.chartPoints[todayIdx >= 0 ? todayIdx : 0];
    const lastProjected = forecast.chartPoints[forecast.chartPoints.length - 1];

    return {
      W,
      H,
      padX,
      budgetLineY,
      actualPts,
      actualAreaPts,
      projectedPts,
      todayCoord: {
        x: toX(lastActual?.day ?? 1),
        y: toY(lastActual?.projectedCumulative ?? 0),
      },
      endCoord: {
        x: toX(lastProjected?.day ?? forecast.totalDaysInMonth),
        y: toY(lastProjected?.projectedCumulative ?? 0),
      },
    };
  }, [forecast]);

  const statusMeta =
    forecast.status === 'on_track'
      ? {
          label: isEn ? 'Safe · On Track' : 'Aman · Sesuai Anggaran',
          badgeCls: 'bg-saku-lime text-[var(--saku-accent-fg)]',
          accentStroke: surface.isDarkSheet
            ? 'var(--color-saku-lime)'
            : 'var(--saku-accent-light-ink)',
          icon: TrendingUp,
        }
      : forecast.status === 'caution'
        ? {
            label: isEn ? 'Caution · Near Limit' : 'Waspada · Mendekati Batas',
            badgeCls: 'bg-amber-100 text-amber-900',
            accentStroke: '#D97706',
            icon: TrendingDown,
          }
        : {
            label: isEn ? 'Risk of Overspend' : 'Berisiko Melebihi Batas',
            badgeCls: 'bg-red-100 text-red-700',
            accentStroke: '#DC2626',
            icon: TrendingDown,
          };

  const StatusIcon = statusMeta.icon;

  const handleFetchInsight = async () => {
    setAiError(null);
    setAiLoading(true);
    try {
      const text = await fetchForecastAiInsight({
        forecast,
        categoryBreakdown: categoryTotals.slice(0, 4).map((c) => ({
          label: c.label,
          spent: c.spent,
        })),
      });
      setAiInsight(text);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal memuat analisis AI.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      {header}

      <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:px-6 lg:pt-2 lg:pb-28 flex-1">
        {/* Left / Top Chart Card */}
        <div className="lg:col-span-5 px-5 pt-1 lg:px-0 lg:pt-0 pb-5">
          {/* Underline Tabs + Period label */}
          <div
            className={`flex items-center justify-between gap-3 border-b ${
              isLightTheme ? 'border-neutral-200' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-6">
              {(
                [
                  { id: 'summary', label: isEn ? 'Summary' : 'Ringkasan' },
                  { id: 'categories', label: isEn ? 'Categories' : 'Kategori' },
                  { id: 'budget', label: isEn ? 'Budget' : 'Anggaran' },
                ] as const
              ).map((tab) => {
                const active = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSubTab(tab.id)}
                    className={`relative flex min-h-[42px] items-center pt-1 pb-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? isLightTheme
                          ? 'text-neutral-900'
                          : 'text-saku-lime'
                        : isLightTheme
                          ? 'text-neutral-500 hover:text-neutral-900'
                          : 'text-[#8D9386] hover:text-white'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full ${
                          isLightTheme ? 'bg-[#0E1109]' : 'bg-saku-lime'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <span
              className={`pb-2 text-xs font-medium whitespace-nowrap shrink-0 ${surface.topMutedText}`}
            >
              {currentMonthKeyLabel}
            </span>
          </div>

        <div className="relative mt-4 overflow-hidden rounded-[24px] bg-[#1A1D14] p-5 text-white ring-1 ring-white/[0.08]">
          <SubtleCardMotif variant={0} />
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#9EA496]">
                  {isEn
                    ? `${activeMonthlyBar.month} net cash flow`
                    : `Arus bersih ${activeMonthlyBar.month}`}
                </p>
                <p className="mt-1 font-display text-[30px] font-bold tracking-[-0.025em] text-white tabular-nums">
                  {isBalanceHidden ? (
                    'Rp ••••••'
                  ) : (
                    <>
                      {activeBarNet > 0 ? '+' : ''}
                      <BalanceText
                        amount={activeBarNet}
                        leadClassName="text-[34px] font-extrabold text-saku-lime"
                      />
                    </>
                  )}
                </p>
              </div>
              <span className="shrink-0 text-[11px] font-semibold text-[#9EA496] tabular-nums">
                {activeMonthlyBar.month === currentMonthShort
                  ? isEn
                    ? 'Current'
                    : 'Berjalan'
                  : isEn
                    ? 'History'
                    : 'Riwayat'}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-white/[0.05] px-3 py-2 text-xs">
              <div>
                <span className="text-[10px] text-[#9EA496]">{isEn ? 'Income' : 'Pemasukan'}</span>
                <p className="font-bold text-saku-lime tabular-nums">
                  {mask(formatIDR(activeMonthlyBar.income))}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#9EA496]">{isEn ? 'Expense' : 'Pengeluaran'}</span>
                <p className="font-bold text-[#F26D6D] tabular-nums">
                  {mask(formatIDR(activeMonthlyBar.expense))}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-6 items-end gap-2 h-32">
              {monthlyBars.map((bar) => {
                const incH = Math.max(10, Math.round((bar.income / maxBarValue) * 100));
                const expH = Math.max(10, Math.round((bar.expense / maxBarValue) * 100));
                const isSelected = bar.month === activeMonthlyBar.month;

                return (
                  <button
                    key={bar.month}
                    type="button"
                    data-testid={`analytics-bar-${bar.month}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedBarMonth(bar.month)}
                    className={`flex h-full flex-col items-center justify-end gap-1.5 rounded-xl py-1 transition-colors ${
                      isSelected ? 'bg-white/[0.08] ring-1 ring-white/15' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex h-22 w-full items-end justify-center gap-1">
                      <div
                        className={`w-2.5 rounded-full transition-all ${
                          isSelected ? 'bg-saku-lime' : 'bg-white/25'
                        }`}
                        style={{ height: `${incH}%` }}
                      />
                      <div
                        className={`w-2.5 rounded-full transition-all ${
                          isSelected ? 'bg-[#F26D6D]' : 'bg-white/15'
                        }`}
                        style={{ height: `${expH}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-semibold ${
                        isSelected ? 'text-white' : 'text-[#7B8273]'
                      }`}
                    >
                      {bar.month}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3 text-xs text-[#9EA496]">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-saku-lime" /> {isEn ? 'Income' : 'Pemasukan'}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#F26D6D]" /> {isEn ? 'Expense' : 'Pengeluaran'}
                </span>
              </div>
              <span className="text-[10px] text-[#7B8273]">
                {isEn ? 'Tap bar' : 'Ketuk batang'} · {currentMonthShort} Net{' '}
                {mask(formatIDR(netFlow, { showSign: true }))}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right / Bottom Sheet */}
      <div
        className={`lg:col-span-7 flex-1 rounded-t-[30px] lg:rounded-[30px] px-5 pt-3 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
      >
        <div className="flex justify-center pb-2 lg:hidden">
          <div
            className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
            aria-hidden="true"
          />
        </div>

        {subTab === 'summary' && (
          <div className="pt-2 space-y-5">
            {/* Smart Budget Forecast Module */}
            <section
              aria-label="Smart Budget Forecast"
              data-testid="smart-budget-forecast"
              className={`rounded-[24px] p-4 ${
                surface.isDarkSheet
                  ? 'border border-white/[0.08] bg-[#1D2017]'
                  : 'border border-neutral-200 bg-[#F8F9F6]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Sparkles className={`h-4 w-4 ${surface.accentTextOnSurface}`} />
                    <h2 className={`text-sm font-extrabold tracking-tight ${surface.primaryText}`}>
                      Smart Budget Forecast
                    </h2>
                  </div>
                  <p className={`mt-0.5 text-[11px] ${surface.secondaryText}`}>
                    {isEn
                      ? `Month-end projection from ${historicalRangeLabel} history & daily burn rate`
                      : `Prediksi akhir bulan dari histori ${historicalRangeLabel} & laju harian`}
                  </p>
                </div>

                <span
                  data-testid="forecast-status-badge"
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${statusMeta.badgeCls}`}
                >
                  <StatusIcon className="h-3 w-3" />
                  <span>{statusMeta.label}</span>
                </span>
              </div>

              <div className={`mt-4 grid grid-cols-2 gap-3 border-y py-3 ${surface.divider}`}>
                <div>
                  <p className={`text-[11px] font-medium ${surface.secondaryText}`}>
                    {isEn ? 'Projected Balance' : 'Prediksi Sisa Saldo'}
                  </p>
                  <p
                    data-testid="forecast-remaining-balance"
                    className={`mt-0.5 text-base font-extrabold tracking-tight tabular-nums ${surface.primaryText}`}
                  >
                    {mask(formatIDR(forecast.predictedRemainingBalance))}
                  </p>
                </div>

                <div className="text-right">
                  <p className={`text-[11px] font-medium ${surface.secondaryText}`}>
                    {isEn ? 'Projected Budget Left' : 'Proyeksi Sisa Anggaran'}
                  </p>
                  <p
                    data-testid="forecast-remaining-budget"
                    className={`mt-0.5 text-base font-extrabold tracking-tight tabular-nums ${
                      forecast.predictedRemainingBudget >= 0
                        ? surface.accentTextOnSurface
                        : 'text-[#DC2626]'
                    }`}
                  >
                    {mask(formatIDR(forecast.predictedRemainingBudget, { showSign: true }))}
                  </p>
                </div>
              </div>

              {/* Trajectory Chart */}
              <div className="mt-3.5">
                <div className={`flex items-center justify-between text-[11px] ${surface.secondaryText}`}>
                  <span>
                    {isEn ? 'Projected spend: ' : 'Proyeksi belanja: '}
                    {mask(formatIDR(forecast.projectedTotalExpense))}
                  </span>
                  <span className={`font-bold tabular-nums ${surface.primaryText}`}>
                    {forecast.budgetUsagePercentProjected}% {isEn ? 'of limit' : 'dari batas'}
                  </span>
                </div>

                <svg
                  viewBox={`0 0 ${svgChart.W} ${svgChart.H}`}
                  className="mt-2 h-24 w-full overflow-visible"
                  role="img"
                  aria-label="Grafik proyeksi pengeluaran terhadap batas anggaran bulanan"
                >
                  <defs>
                    <linearGradient id="sakuForecastArea" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={surface.isDarkSheet ? 'var(--color-saku-lime)' : '#14170F'}
                        stopOpacity="0.22"
                      />
                      <stop
                        offset="100%"
                        stopColor={surface.isDarkSheet ? 'var(--color-saku-lime)' : '#14170F'}
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>
                  {/* Monthly Budget Limit Line */}
                  <line
                    x1={svgChart.padX}
                    y1={svgChart.budgetLineY}
                    x2={svgChart.W - svgChart.padX}
                    y2={svgChart.budgetLineY}
                    stroke="#A3A3A3"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  {/* Actual Spend Subtle Area Fill */}
                  {svgChart.actualAreaPts && (
                    <polygon fill="url(#sakuForecastArea)" points={svgChart.actualAreaPts} />
                  )}
                  {/* Actual Spend Polyline */}
                  {svgChart.actualPts && (
                    <polyline
                      fill="none"
                      stroke={surface.isDarkSheet ? '#F5F7F2' : '#14170F'}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={svgChart.actualPts}
                    />
                  )}
                  {/* Projected Trajectory to End of Month */}
                  {svgChart.projectedPts && (
                    <polyline
                      fill="none"
                      stroke={statusMeta.accentStroke}
                      strokeWidth="3"
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={svgChart.projectedPts}
                    />
                  )}
                  <circle
                    cx={svgChart.todayCoord.x}
                    cy={svgChart.todayCoord.y}
                    r="4"
                    fill="var(--color-saku-lime)"
                    stroke="#14170F"
                    strokeWidth="2"
                  />
                  <circle
                    cx={svgChart.endCoord.x}
                    cy={svgChart.endCoord.y}
                    r="4"
                    fill={statusMeta.accentStroke}
                  />
                </svg>

                <div className={`flex items-center justify-between text-[10px] font-semibold ${surface.mutedText}`}>
                  <span>H1</span>
                  <span>
                    {isEn ? 'Historical avg: ' : 'Rata-rata historis: '}
                    {mask(formatIDR(forecast.historicalAvgMonthlySpend))}/bln
                  </span>
                  <span>H{forecast.totalDaysInMonth}</span>
                </div>
              </div>

              <div className={`mt-3 flex items-center justify-between text-xs ${surface.secondaryText}`}>
                <span>
                  {isEn ? 'Daily pace: ' : 'Laju harian: '}
                  <strong className={`${surface.primaryText} tabular-nums`}>
                    {mask(formatIDR(forecast.currentDailyBurnRate))}
                  </strong>
                  {isEn ? '/day' : '/hr'}
                </span>
                <span>
                  {isEn ? 'Bills left: ' : 'Tagihan tersisa: '}
                  <strong className={`${surface.primaryText} tabular-nums`}>
                    {mask(formatIDR(forecast.upcomingBillsTotal))}
                  </strong>
                </span>
              </div>

              {aiLoading && !aiInsight && (
                <div
                  aria-busy="true"
                  className="mt-3 rounded-2xl bg-[#14170F] p-3 ring-1 ring-white/10"
                >
                  <div className="h-3 w-28 rounded-full saku-shimmer" />
                  <div className="mt-2 h-2.5 w-full rounded-full saku-shimmer" />
                  <div className="mt-1.5 h-2.5 w-4/5 rounded-full saku-shimmer" />
                </div>
              )}

              {aiInsight && (
                <div className="mt-3 rounded-2xl bg-[#14170F] p-3 text-xs leading-relaxed text-white ring-1 ring-white/10">
                  <p className="font-bold text-saku-lime">
                    {isEn ? 'Kira AI Analysis' : 'Analisis Kira AI'}
                  </p>
                  <p className="mt-1 text-white/90">{aiInsight}</p>
                </div>
              )}

              {aiError && (
                <p role="alert" className="mt-2.5 text-xs font-semibold text-[#DC2626]">
                  {aiError}
                </p>
              )}

              <div className="mt-3.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleFetchInsight()}
                  disabled={aiLoading}
                  data-testid="forecast-ai-insight-btn"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95 disabled:opacity-60"
                >
                  {aiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {aiInsight
                      ? isEn
                        ? 'Refresh AI Analysis'
                        : 'Segarkan Analisis AI'
                      : isEn
                        ? 'AI Analysis'
                        : 'Analisis AI'}
                  </span>
                </button>

                {onOpenSavvy && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenSavvy(
                        `Jelaskan Smart Budget Forecast bulan ini: prediksi sisa saldo ${formatIDR(
                          forecast.predictedRemainingBalance
                        )}, proyeksi pengeluaran ${formatIDR(
                          forecast.projectedTotalExpense
                        )} dari anggaran ${formatIDR(forecast.monthlyBudget)}. Apa saran terbaiknya?`
                      )
                    }
                    className={`inline-flex h-10 items-center rounded-full px-4 text-xs font-bold transition-colors ${
                      surface.isDarkSheet
                        ? 'bg-white/10 text-white hover:bg-white/15'
                        : 'bg-white text-neutral-900 ring-1 ring-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    {isEn ? 'Ask Kira' : 'Tanya Kira'}
                  </button>
                )}
              </div>
            </section>

            {/* Standard Current Month Summary */}
            <div>
              <div className="flex items-center justify-between gap-2 pb-3">
                <div>
                  <h2 className={`text-base font-bold ${surface.primaryText}`}>
                    {isEn ? `${currentMonthFull} Summary` : `Ringkasan ${currentMonthFull}`}
                  </h2>
                  <span className={`text-xs font-semibold tabular-nums ${surface.secondaryText}`}>
                    {currentMonthTransactions.length} {isEn ? 'transactions' : 'transaksi'}
                  </span>
                </div>
                {onOpenShareReport && (
                  <button
                    type="button"
                    onClick={onOpenShareReport}
                    data-testid="analytics-share-report-btn"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-95 hover:bg-saku-lime-hover whitespace-nowrap"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{t.analytics.shareReport}</span>
                  </button>
                )}
              </div>

              <div className={`divide-y ${surface.divider}`}>
                <div className="flex items-center justify-between py-3.5">
                  <div>
                    <p className={`text-sm font-semibold ${surface.primaryText}`}>
                      {isEn ? 'Income' : 'Pemasukan'}
                    </p>
                    <p className={`text-xs ${surface.secondaryText}`}>
                      {isEn ? 'Total money in this month' : 'Total uang masuk bulan ini'}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#16A34A] tabular-nums">
                    {mask(formatIDR(summary.monthlyIncome, { showSign: true }))}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3.5">
                  <div>
                    <p className={`text-sm font-semibold ${surface.primaryText}`}>
                      {isEn ? 'Expenses' : 'Pengeluaran'}
                    </p>
                    <p className={`text-xs ${surface.secondaryText}`}>
                      {isEn ? 'Total spending & bills' : 'Total belanja & tagihan'}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#DC2626] tabular-nums">
                    {mask(formatIDR(-summary.monthlyExpense, { showSign: true }))}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3.5">
                  <div>
                    <p className={`text-sm font-semibold ${surface.primaryText}`}>
                      {isEn ? 'Safe Daily Limit' : 'Batas Harian Aman'}
                    </p>
                    <p className={`text-xs ${surface.secondaryText}`}>
                      {isEn ? 'Remaining budget divided by days left' : 'Sisa anggaran dibagi sisa hari'}
                    </p>
                  </div>
                  <span className={`text-sm font-bold tabular-nums ${surface.primaryText}`}>
                    {mask(formatIDR(summary.dailySafeSpend))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {subTab === 'categories' && (
          <div className="pt-2 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className={`text-base font-bold ${surface.primaryText}`}>
                {isEn ? 'Spending by Category' : 'Pengeluaran per Kategori'}
              </h2>
              <span className={`text-xs font-semibold tabular-nums ${surface.secondaryText}`}>
                {donutSegments.length} {isEn ? 'active' : 'aktif'}
              </span>
            </div>

            {/* SVG Category Donut Summary Card */}
            <div
              data-testid="analytics-category-donut"
              className={`rounded-[24px] p-4 ${
                surface.isDarkSheet
                  ? 'border border-white/[0.08] bg-[#191D14]'
                  : 'border border-neutral-200/80 bg-[#F8F9F6]'
              }`}
            >
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 112 112" className="h-32 w-32 -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r="44"
                      fill="none"
                      stroke={surface.isDarkSheet ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}
                      strokeWidth="12"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.id}
                        cx="56"
                        cy="56"
                        r="44"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="12"
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        strokeLinecap="round"
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                    <span className={`text-[10px] font-medium ${surface.secondaryText}`}>
                      {isEn ? 'Total' : 'Total Keluar'}
                    </span>
                    <p className={`text-xs font-extrabold tabular-nums ${surface.primaryText}`}>
                      {isBalanceHidden ? (
                        'Rp ••••'
                      ) : (
                        <BalanceText
                          amount={summary.monthlyExpense}
                          leadClassName="text-sm font-black"
                        />
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid w-full grid-cols-2 gap-x-3 gap-y-2">
                  {donutSegments.slice(0, 6).map((seg) => (
                    <div key={seg.id} className="flex items-center justify-between gap-2 min-w-0">
                      <span className={`flex items-center gap-1.5 min-w-0 text-xs ${surface.primaryText}`}>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate font-semibold">{seg.label}</span>
                      </span>
                      <span className={`shrink-0 text-[11px] font-bold tabular-nums ${surface.secondaryText}`}>
                        {seg.percent}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3.5">
              {categoryTotals.map((cat) => {
                const segMatch = donutSegments.find((s) => s.id === cat.id);
                const ratio =
                  summary.monthlyExpense > 0
                    ? Math.round((cat.spent / summary.monthlyExpense) * 100)
                    : 0;
                const barColor =
                  segMatch?.color ?? (surface.isDarkSheet ? 'var(--color-saku-lime)' : '#0E1109');

                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className={`flex items-center gap-2 font-semibold min-w-0 ${surface.primaryText}`}>
                        <AppIcon icon={cat.emoji} className="h-4 w-4 shrink-0" />
                        <span className="truncate">{cat.label}</span>
                      </span>
                      <span className={`shrink-0 font-bold tabular-nums ${surface.primaryText}`}>
                        {mask(formatIDR(cat.spent))} · {ratio}%
                      </span>
                    </div>
                    <div
                      className={`h-2 w-full overflow-hidden rounded-full ${
                        surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-100'
                      }`}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${ratio}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {subTab === 'budget' && (
          <div className="pt-2">
            <h2 className={`pb-1.5 text-base font-bold ${surface.primaryText}`}>
              {isEn ? 'Monthly Budget Limit' : 'Pengaturan Anggaran Bulanan'}
            </h2>
            <p className={`pb-4 text-xs ${surface.secondaryText}`}>
              {isEn
                ? 'Adjust your monthly spending cap to calculate your daily safe limit.'
                : 'Sesuaikan target batas pengeluaran bulanan untuk menghitung batas aman harian secara otomatis.'}
            </p>

            <div
              className={`rounded-2xl p-4 ${
                surface.isDarkSheet ? 'bg-white/[0.07] border border-white/10' : 'bg-neutral-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${surface.secondaryText}`}>
                  {isEn ? 'Current Limit' : 'Batas Saat Ini'}
                </span>
                <span className={`text-lg font-extrabold tabular-nums ${surface.primaryText}`}>
                  {mask(formatIDR(summary.monthlyBudget))}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[3000000, 4500000, 6000000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      onUpdateBudget(preset);
                      setCustomBudgetInput(String(preset));
                      setBudgetError('');
                    }}
                    className={`h-11 rounded-full text-xs font-bold transition-colors tabular-nums ${
                      summary.monthlyBudget === preset
                        ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                        : surface.isDarkSheet
                          ? 'bg-white/10 text-white hover:bg-white/15'
                          : 'bg-white text-neutral-800 hover:bg-neutral-50'
                    }`}
                  >
                    {formatIDR(preset)}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(customBudgetInput) || 0;
                  if (parsed <= 0) {
                    setBudgetError(
                      isEn
                        ? 'Enter a monthly limit greater than 0.'
                        : 'Masukkan batas anggaran lebih dari Rp 0.'
                    );
                    return;
                  }
                  onUpdateBudget(parsed);
                  setBudgetError('');
                }}
                className="mt-3 space-y-1.5"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    data-testid="analytics-custom-budget-input"
                    aria-label={isEn ? 'Custom monthly limit' : 'Batas anggaran kustom'}
                    value={customBudgetInput}
                    onChange={(e) => {
                      setCustomBudgetInput(e.target.value.replace(/\D/g, ''));
                      setBudgetError('');
                    }}
                    placeholder={isEn ? 'Custom limit (Rp)' : 'Nominal kustom (Rp)'}
                    className={`h-11 flex-1 rounded-2xl border px-3.5 text-sm font-bold tabular-nums focus:outline-none ${
                      surface.isDarkSheet
                        ? 'border-white/15 bg-white/[0.08] text-white placeholder:text-white/40 focus:border-saku-lime'
                        : 'border-neutral-200 bg-white text-neutral-900 focus:border-[#0E1109]'
                    }`}
                  />
                  <button
                    type="submit"
                    data-testid="analytics-custom-budget-save"
                    className="h-11 rounded-2xl bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
                  >
                    {isEn ? 'Save' : 'Simpan'}
                  </button>
                </div>
                {budgetError && (
                  <p role="alert" className="text-xs font-semibold text-[#DC2626]">
                    {budgetError}
                  </p>
                )}
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}
