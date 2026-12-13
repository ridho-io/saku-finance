import type { SavingsGoal } from '../types/finance';
import type { CategoryBudgetProgress } from './financeModules';

export const CATEGORY_CHART_PALETTE = [
  '#D2FC2B',
  '#38BDF8',
  '#FB923C',
  '#A78BFA',
  '#34D399',
  '#F472B6',
  '#FBBF24',
  '#94A3B8',
] as const;

export interface BudgetAllocationSegment {
  categoryId: string;
  label: string;
  emoji: string;
  spent: number;
  limit: number;
  shareOfBudgetPct: number;
  color: string;
  status: CategoryBudgetProgress['status'];
}

export function computeBudgetAllocationSegments(
  categories: CategoryBudgetProgress[],
  monthlyBudget: number
): BudgetAllocationSegment[] {
  const denom = Math.max(1, monthlyBudget, categories.reduce((s, c) => s + c.spent, 0));
  return categories
    .filter((c) => c.spent > 0)
    .slice()
    .sort((a, b) => b.spent - a.spent)
    .map((cat, idx) => ({
      categoryId: cat.categoryId,
      label: cat.label,
      emoji: cat.emoji,
      spent: cat.spent,
      limit: cat.limit,
      shareOfBudgetPct: Math.max(2, Math.round((cat.spent / denom) * 100)),
      color:
        cat.status === 'over'
          ? '#F26D6D'
          : cat.status === 'warning'
            ? '#FBBF24'
            : CATEGORY_CHART_PALETTE[idx % CATEGORY_CHART_PALETTE.length],
      status: cat.status,
    }));
}

export function computeBudgetDailySafe(
  monthlyBudget: number,
  totalSpent: number,
  daysRemaining = 7
): {
  remainingTotal: number;
  safePerDay: number;
  usagePct: number;
} {
  const cleanBudget = Math.max(0, monthlyBudget);
  const cleanSpent = Math.max(0, totalSpent);
  const remainingTotal = cleanBudget - cleanSpent;
  const safeDays = Math.max(1, daysRemaining);
  const safePerDay = remainingTotal > 0 ? Math.floor(remainingTotal / safeDays) : 0;
  const usagePct = cleanBudget > 0 ? Math.round((cleanSpent / cleanBudget) * 100) : 0;

  return {
    remainingTotal,
    safePerDay,
    usagePct,
  };
}

export interface GoalInsightMetrics {
  percent: number;
  remainingAmount: number;
  isReached: boolean;
  monthsRemainingEstimate: number | null;
  suggestedMonthlySave: number | null;
}

const MONTHS_SHORT_LOWER: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

export function parseGoalDeadlineMonthsRemaining(
  deadlineLabel: string,
  baselineYear = 2026,
  baselineMonthIdx = 10
): number | null {
  const match = deadlineLabel.trim().match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (!match) return null;
  const monthIdx = MONTHS_SHORT_LOWER[match[1].toLowerCase()];
  const year = Number(match[2]);
  if (monthIdx === undefined || !Number.isFinite(year)) return null;
  const diff = (year - baselineYear) * 12 + (monthIdx - baselineMonthIdx);
  return Math.max(1, diff);
}

export function computeGoalInsights(goal: SavingsGoal): GoalInsightMetrics {
  const safeTarget = Math.max(1, goal.targetAmount);
  const safeCurrent = Math.max(0, goal.currentAmount);
  const percent = Math.min(100, Math.round((safeCurrent / safeTarget) * 100));
  const remainingAmount = Math.max(0, goal.targetAmount - safeCurrent);
  const isReached = remainingAmount === 0;
  const monthsRemainingEstimate = parseGoalDeadlineMonthsRemaining(goal.deadlineLabel);
  const suggestedMonthlySave =
    !isReached && monthsRemainingEstimate !== null
      ? Math.ceil(remainingAmount / monthsRemainingEstimate)
      : null;

  return {
    percent,
    remainingAmount,
    isReached,
    monthsRemainingEstimate,
    suggestedMonthlySave,
  };
}

export interface DebtRatioSplit {
  hutangPct: number;
  piutangPct: number;
  netPosition: number;
  dominantSide: 'piutang' | 'hutang' | 'balanced';
}

export function computeDebtRatioSplit(totalHutang: number, totalPiutang: number): DebtRatioSplit {
  const h = Math.max(0, totalHutang);
  const p = Math.max(0, totalPiutang);
  const sum = h + p;

  if (sum === 0) {
    return {
      hutangPct: 50,
      piutangPct: 50,
      netPosition: 0,
      dominantSide: 'balanced',
    };
  }

  const hutangPct = Math.round((h / sum) * 100);
  const piutangPct = 100 - hutangPct;
  const netPosition = p - h;

  return {
    hutangPct,
    piutangPct,
    netPosition,
    dominantSide: netPosition > 0 ? 'piutang' : netPosition < 0 ? 'hutang' : 'balanced',
  };
}

export interface DonutCategorySegment {
  id: string;
  label: string;
  emoji: string;
  spent: number;
  percent: number;
  color: string;
  dashArray: string;
  dashOffset: number;
}

export function computeCategoryDonutSegments(
  categories: Array<{ id: string; label: string; emoji: string; spent: number }>,
  totalExpense: number,
  radius = 44
): DonutCategorySegment[] {
  const circumference = 2 * Math.PI * radius;
  const active = categories.filter((c) => c.spent > 0);
  const denom = Math.max(1, totalExpense, active.reduce((s, c) => s + c.spent, 0));

  let cumulativeLength = 0;
  return active.map((cat, idx) => {
    const fraction = cat.spent / denom;
    const rawLength = fraction * circumference;
    const gap = active.length > 1 ? Math.min(3.5, rawLength * 0.25) : 0;
    const visibleLength = Math.max(0, rawLength - gap);
    const offset = -cumulativeLength;
    cumulativeLength += rawLength;

    return {
      id: cat.id,
      label: cat.label,
      emoji: cat.emoji,
      spent: cat.spent,
      percent: Math.round(fraction * 100),
      color: CATEGORY_CHART_PALETTE[idx % CATEGORY_CHART_PALETTE.length],
      dashArray: `${visibleLength.toFixed(2)} ${(circumference - visibleLength).toFixed(2)}`,
      dashOffset: Number(offset.toFixed(2)),
    };
  });
}
