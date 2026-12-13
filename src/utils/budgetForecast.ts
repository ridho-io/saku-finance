import type { AppSettings, MonthlySummary, RecurringItem, Transaction } from '../types/finance';
import { getDaysInMonth, getLocalMonthName } from './datePicker';

export interface HistoricalMonthStat {
  month: string;
  income: number;
  expense: number;
  daysInMonth?: number;
}

/**
 * Builds monthly historical stats for the past `count` calendar months strictly from
 * recorded transactions (excluding internal transfers and items excluded from reports).
 */
export function buildHistoricalMonthsFromTransactions(
  transactions: Transaction[],
  count = 5,
  now: Date = new Date(),
  language: AppSettings['language'] = 'Indonesia'
): HistoricalMonthStat[] {
  const safeCount = Math.max(1, Math.round(count));
  const totalsByMonthKey = new Map<string, { income: number; expense: number }>();

  for (const tx of transactions) {
    if (!tx.includeInReport || tx.type === 'transfer') continue;
    const monthKey = tx.dateISO.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;
    const entry = totalsByMonthKey.get(monthKey) ?? { income: 0, expense: 0 };
    if (tx.type === 'income') entry.income += tx.amount;
    if (tx.type === 'expense') entry.expense += tx.amount;
    totalsByMonthKey.set(monthKey, entry);
  }

  const results: HistoricalMonthStat[] = [];
  for (let i = safeCount; i >= 1; i -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const totals = totalsByMonthKey.get(key);
    results.push({
      month: getLocalMonthName(dt.getMonth(), language, true),
      income: totals?.income ?? 0,
      expense: totals?.expense ?? 0,
      daysInMonth: getDaysInMonth(dt.getFullYear(), dt.getMonth()),
    });
  }
  return results;
}

export interface ForecastChartPoint {
  day: number;
  label: string;
  actualCumulative: number | null;
  projectedCumulative: number;
  budgetPace: number;
}

export type ForecastStatus = 'on_track' | 'caution' | 'over_budget';

export interface SmartBudgetForecastResult {
  actualSpent: number;
  monthlyBudget: number;
  historicalAvgMonthlySpend: number;
  historicalDailyAvg: number;
  currentDailyBurnRate: number;
  upcomingBillsTotal: number;
  upcomingIncomeTotal: number;
  projectedTotalExpense: number;
  predictedRemainingBalance: number;
  predictedRemainingBudget: number;
  budgetUsagePercentProjected: number;
  status: ForecastStatus;
  recommendedDailyCap: number;
  elapsedDays: number;
  remainingDays: number;
  totalDaysInMonth: number;
  chartPoints: ForecastChartPoint[];
}

export interface ComputeSmartBudgetForecastInput {
  summary: MonthlySummary;
  transactions: Transaction[];
  historicalMonths: HistoricalMonthStat[];
  recurringItems?: RecurringItem[];
  currentDayOfMonth?: number;
  totalDaysInMonth?: number;
}

/**
 * Computes end-of-month balance and budget forecast by blending historical monthly
 * transaction patterns, live current-month daily burn rate, and upcoming recurring items.
 */
export function computeSmartBudgetForecast({
  summary,
  transactions,
  historicalMonths,
  recurringItems = [],
  currentDayOfMonth = 29,
  totalDaysInMonth = 30,
}: ComputeSmartBudgetForecastInput): SmartBudgetForecastResult {
  const safeTotalDays = Math.max(1, Math.round(totalDaysInMonth));
  const safeElapsedDays = Math.max(1, Math.min(safeTotalDays, Math.round(currentDayOfMonth)));
  const remainingDays = Math.max(0, safeTotalDays - safeElapsedDays);

  // Use live actual monthly expense from summary or fallback to summing expense txs
  const actualSpent = Math.max(0, Math.round(summary.monthlyExpense));
  const monthlyBudget = Math.max(0, Math.round(summary.monthlyBudget));

  // Analyze transaction volatility: separate recurring-like bills from variable daily spend
  let variableSpentSoFar = 0;
  for (const tx of transactions) {
    if (tx.type !== 'expense' || !tx.includeInReport) continue;
    variableSpentSoFar += tx.amount;
  }
  const effectiveSpent = actualSpent > 0 ? actualSpent : variableSpentSoFar;

  // Historical baseline across non-empty prior months so months with zero logged data
  // don't artificially drag the daily burn average down toward zero.
  const validHistory = historicalMonths.filter((m) => m.expense > 0 || m.income > 0);
  const historicalAvgMonthlySpend =
    validHistory.length > 0
      ? Math.round(
          validHistory.reduce((sum, item) => sum + item.expense, 0) / validHistory.length
        )
      : effectiveSpent;

  const historicalDailyAvg =
    validHistory.length > 0
      ? Math.round(
          validHistory.reduce(
            (sum, item) => sum + item.expense / Math.max(1, item.daysInMonth ?? 30),
            0
          ) / validHistory.length
        )
      : Math.round(effectiveSpent / safeElapsedDays);

  // Live current-month daily burn rate
  const liveDailyRate = effectiveSpent / safeElapsedDays;

  // Early in the month (< 7 days), lean more heavily on historical daily patterns;
  // later in the month, lean more heavily on observed current-month spending pace.
  const currentMonthWeight = Math.min(0.75, Math.max(0.3, safeElapsedDays / safeTotalDays));
  const historicalWeight = 1 - currentMonthWeight;
  const currentDailyBurnRate = Math.max(
    0,
    Math.round(liveDailyRate * currentMonthWeight + historicalDailyAvg * historicalWeight)
  );

  // Upcoming active recurring bills/income whose due date falls in the remaining days of the month
  let upcomingBillsTotal = 0;
  let upcomingIncomeTotal = 0;

  for (const item of recurringItems) {
    if (!item.isActive) continue;
    const dueDayMatch = item.nextDueDateISO.match(/^\d{4}-\d{2}-(\d{2})/);
    const dueDay = dueDayMatch ? Number.parseInt(dueDayMatch[1], 10) : 0;
    if (dueDay > safeElapsedDays && dueDay <= safeTotalDays) {
      if (item.type === 'expense') upcomingBillsTotal += item.amount;
      if (item.type === 'income') upcomingIncomeTotal += item.amount;
    }
  }

  const remainingProjectedSpend = Math.round(currentDailyBurnRate * remainingDays + upcomingBillsTotal);
  const projectedTotalExpense = Math.round(effectiveSpent + remainingProjectedSpend);
  const predictedRemainingBalance = Math.round(
    summary.totalBalance - remainingProjectedSpend + upcomingIncomeTotal
  );
  const predictedRemainingBudget = Math.round(monthlyBudget - projectedTotalExpense);

  const budgetUsagePercentProjected =
    monthlyBudget > 0 ? Math.round((projectedTotalExpense / monthlyBudget) * 100) : 0;

  let status: ForecastStatus = 'on_track';
  if (monthlyBudget > 0) {
    if (projectedTotalExpense > monthlyBudget) {
      status = 'over_budget';
    } else if (projectedTotalExpense >= monthlyBudget * 0.85) {
      status = 'caution';
    }
  }

  const remainingBudgetRaw = Math.max(0, monthlyBudget - effectiveSpent - upcomingBillsTotal);
  const recommendedDailyCap =
    remainingDays > 0 ? Math.round(remainingBudgetRaw / remainingDays) : 0;

  // Build trajectory points for clean SVG sparkline visualization
  const checkpoints = Array.from(
    new Set([1, 7, 14, 21, safeElapsedDays, safeTotalDays].filter((d) => d >= 1 && d <= safeTotalDays))
  ).sort((a, b) => a - b);

  const chartPoints: ForecastChartPoint[] = checkpoints.map((day) => {
    const budgetPace = Math.round((monthlyBudget / safeTotalDays) * day);
    if (day <= safeElapsedDays) {
      const actualAtDay = Math.round((effectiveSpent / safeElapsedDays) * day);
      return {
        day,
        label: day === safeElapsedDays ? 'Hari ini' : `H${day}`,
        actualCumulative: actualAtDay,
        projectedCumulative: actualAtDay,
        budgetPace,
      };
    }

    const daysBeyondToday = day - safeElapsedDays;
    const progressFrac = remainingDays > 0 ? daysBeyondToday / remainingDays : 1;
    return {
      day,
      label: day === safeTotalDays ? `H${day}` : `H${day}`,
      actualCumulative: null,
      projectedCumulative: Math.round(effectiveSpent + remainingProjectedSpend * progressFrac),
      budgetPace,
    };
  });

  return {
    actualSpent: effectiveSpent,
    monthlyBudget,
    historicalAvgMonthlySpend,
    historicalDailyAvg,
    currentDailyBurnRate,
    upcomingBillsTotal,
    upcomingIncomeTotal,
    projectedTotalExpense,
    predictedRemainingBalance,
    predictedRemainingBudget,
    budgetUsagePercentProjected,
    status,
    recommendedDailyCap,
    elapsedDays: safeElapsedDays,
    remainingDays,
    totalDaysInMonth: safeTotalDays,
    chartPoints,
  };
}
