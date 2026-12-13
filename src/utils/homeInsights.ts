import type {
  DebtRecord,
  MonthlySummary,
  RecurringItem,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/finance';
import type { CategoryBudgetProgress, DebtSummary } from './financeModules';
import { computeCreditCardMetrics, computeCreditPortfolioTotals } from './creditCard';
import { computeDebtSummary } from './financeModules';
import {
  computeDaysUntilDue,
  formatShortIndoDate,
  resolveUpcomingDueDateISO,
} from './recurringReminders';

export interface UpcomingBillInsight {
  itemId: string;
  title: string;
  emoji: string;
  amount: number;
  dueDateISO: string;
  dueDateLabel: string;
  daysUntilDue: number;
  walletName: string;
  kindTag: 'rutin' | 'cicilan' | 'pinjaman';
  installmentProgressLabel: string | null;
  isUrgent: boolean;
}

export interface GoalInsightSummary {
  totalGoalsCount: number;
  activeGoalsCount: number;
  totalSaved: number;
  totalTarget: number;
  featuredGoal: {
    id: string;
    title: string;
    emoji: string;
    currentAmount: number;
    targetAmount: number;
    remainingAmount: number;
    percent: number;
    deadlineLabel: string;
  } | null;
}

export interface WalletDominanceSummary {
  walletCount: number;
  topWalletName: string;
  topWalletSharePercent: number;
}

export interface HomeInsightsData {
  topExpenseCategories: {
    emojis: string[];
    extraCount: number;
    topLabel: string | null;
  };
  bills: {
    activeCount: number;
    installmentsCount: number;
    totalMonthlyAmount: number;
    nextItem: UpcomingBillInsight | null;
  };
  budget: {
    budgetRatio: number;
    remainingBudget: number;
    isOverBudget: boolean;
    tightestCategory: CategoryBudgetProgress | null;
    warningOrOverCount: number;
  };
  cashflow: {
    net: number;
    savingRatePercent: number;
  };
  goals: GoalInsightSummary;
  debts: DebtSummary & {
    soonestItem: DebtRecord | null;
  };
  wallets: WalletDominanceSummary;
  creditCards: {
    count: number;
    totalDebt: number;
    totalLimit: number;
    availableLimit: number;
    nextDue: {
      walletId: string;
      shortName: string;
      usedAmount: number;
      nextDueISO: string;
      daysUntilDue: number;
    } | null;
  };
}

export interface BuildHomeInsightsInput {
  summary: MonthlySummary;
  transactions: Transaction[];
  wallets: Wallet[];
  recurringItems: RecurringItem[];
  categoryBudgetProgress?: CategoryBudgetProgress[];
  savingsGoals?: SavingsGoal[];
  debts?: DebtRecord[];
  referenceDate?: Date;
}

export function formatDueCountdownLabel(daysUntilDue: number, language: 'Indonesia' | 'English' = 'Indonesia'): string {
  if (daysUntilDue <= 0) return language === 'English' ? 'Due today' : 'Hari ini';
  if (daysUntilDue === 1) return language === 'English' ? 'Tomorrow' : 'Besok';
  return language === 'English' ? `In ${daysUntilDue}d` : `${daysUntilDue} hari lagi`;
}

export function buildHomeInsightsData({
  summary,
  transactions,
  wallets,
  recurringItems,
  categoryBudgetProgress = [],
  savingsGoals = [],
  debts = [],
  referenceDate = new Date(),
}: BuildHomeInsightsInput): HomeInsightsData {
  // 1. Top expense categories
  const categoryTotals = new Map<string, { emoji: string; label: string; total: number }>();
  for (const tx of transactions) {
    if (tx.type !== 'expense' || !tx.includeInReport) continue;
    const prev = categoryTotals.get(tx.categoryId);
    if (prev) {
      prev.total += tx.amount;
    } else {
      categoryTotals.set(tx.categoryId, {
        emoji: tx.categoryEmoji,
        label: tx.categoryLabel,
        total: tx.amount,
      });
    }
  }
  const sortedCategories = Array.from(categoryTotals.values()).sort((a, b) => b.total - a.total);

  // 2. Upcoming recurring bills & cicilan
  const walletMap = new Map(wallets.map((w) => [w.id, w.shortName]));
  const activeExpenseRecurring = recurringItems.filter((r) => r.isActive && r.type === 'expense');

  const computedBills: UpcomingBillInsight[] = activeExpenseRecurring
    .map((item) => {
      const effectiveDueISO = resolveUpcomingDueDateISO(
        item.nextDueDateISO,
        item.cycle,
        referenceDate
      );
      const daysUntilDue = computeDaysUntilDue(effectiveDueISO, referenceDate);
      const kindTag = item.kindTag ?? 'rutin';
      const hasInstallments =
        (kindTag === 'cicilan' || kindTag === 'pinjaman') &&
        typeof item.totalInstallments === 'number' &&
        item.totalInstallments > 0;
      const paid = Math.max(0, item.paidInstallments ?? 0);

      return {
        itemId: item.id,
        title: item.title,
        emoji: item.emoji || 'repeat',
        amount: item.amount,
        dueDateISO: effectiveDueISO,
        dueDateLabel: formatShortIndoDate(effectiveDueISO),
        daysUntilDue,
        walletName: walletMap.get(item.walletId) ?? 'Dompet utama',
        kindTag,
        installmentProgressLabel: hasInstallments ? `${paid}/${item.totalInstallments}` : null,
        isUrgent: daysUntilDue <= 3,
      };
    })
    .sort((a, b) => {
      // Prioritize soonest due date; break ties by installment/loan priority then larger amount
      if (a.daysUntilDue !== b.daysUntilDue) return a.daysUntilDue - b.daysUntilDue;
      const aIsDebt = a.kindTag === 'cicilan' || a.kindTag === 'pinjaman' ? 0 : 1;
      const bIsDebt = b.kindTag === 'cicilan' || b.kindTag === 'pinjaman' ? 0 : 1;
      if (aIsDebt !== bIsDebt) return aIsDebt - bIsDebt;
      return b.amount - a.amount;
    });

  const installmentsCount = activeExpenseRecurring.filter(
    (r) => r.kindTag === 'cicilan' || r.kindTag === 'pinjaman'
  ).length;
  const totalMonthlyAmount = activeExpenseRecurring.reduce((sum, item) => sum + item.amount, 0);

  // 3. Budget summary & tightest category
  const budgetRatio =
    summary.monthlyBudget > 0
      ? Math.min(100, Math.round((summary.monthlyExpense / summary.monthlyBudget) * 100))
      : 0;
  const remainingBudget = Math.max(0, summary.monthlyBudget - summary.monthlyExpense);
  const isOverBudget = summary.monthlyExpense > summary.monthlyBudget;
  const sortedCatBudgets = [...categoryBudgetProgress]
    .filter((c) => c.limit > 0)
    .sort((a, b) => b.percent - a.percent);
  const tightestCategory = sortedCatBudgets.find((c) => c.spent > 0) ?? sortedCatBudgets[0] ?? null;
  const warningOrOverCount = categoryBudgetProgress.filter(
    (c) => c.status === 'warning' || c.status === 'over'
  ).length;

  // 4. Cashflow & saving rate
  const cashflowNet = summary.monthlyIncome - summary.monthlyExpense;
  const savingRatePercent =
    summary.monthlyIncome > 0
      ? Math.max(-99, Math.min(100, Math.round((cashflowNet / summary.monthlyIncome) * 100)))
      : 0;

  // 5. Savings goals
  const totalSaved = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = savingsGoals.reduce((sum, g) => sum + g.targetAmount, 0);
  const goalCandidates = savingsGoals.map((goal) => {
    const pct =
      goal.targetAmount > 0
        ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
        : 0;
    return {
      id: goal.id,
      title: goal.title,
      emoji: goal.emoji || 'target',
      currentAmount: goal.currentAmount,
      targetAmount: goal.targetAmount,
      remainingAmount: Math.max(0, goal.targetAmount - goal.currentAmount),
      percent: pct,
      deadlineLabel: goal.deadlineLabel,
    };
  });
  const activeGoals = goalCandidates.filter((g) => g.percent < 100);
  const featuredGoal =
    [...activeGoals].sort((a, b) => b.percent - a.percent)[0] ?? goalCandidates[0] ?? null;

  // 6. Debts & receivables
  const debtSummary = computeDebtSummary(debts);
  const activeDebts = debts.filter((d) => !d.isSettled);
  const soonestItem =
    activeDebts.find((d) => d.kind === 'hutang') ?? activeDebts[0] ?? null;

  // 7. Wallets dominance (exclude credit card debt from liquid wallet share)
  const liquidWallets = wallets.filter((w) => w.type !== 'credit');
  const totalWalletBalance = liquidWallets.reduce((sum, w) => sum + Math.max(0, w.balance), 0);
  const sortedWallets = [...liquidWallets].sort((a, b) => b.balance - a.balance);
  const topWallet = sortedWallets[0];
  const topWalletSharePercent =
    topWallet && totalWalletBalance > 0
      ? Math.round((Math.max(0, topWallet.balance) / totalWalletBalance) * 100)
      : 0;

  // 8. Credit cards portfolio & soonest due
  const ccTotals = computeCreditPortfolioTotals(wallets);
  const ccDueCandidates = wallets
    .filter((w) => w.type === 'credit')
    .map((w) => {
      const m = computeCreditCardMetrics(w, transactions, referenceDate);
      return {
        walletId: w.id,
        shortName: w.shortName,
        usedAmount: m.usedAmount,
        nextDueISO: m.nextDueISO,
        daysUntilDue: m.daysUntilDue,
      };
    })
    .filter((item) => item.usedAmount > 0)
    .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

  return {
    topExpenseCategories: {
      emojis: sortedCategories.slice(0, 2).map((c) => c.emoji),
      extraCount: Math.max(0, sortedCategories.length - 2),
      topLabel: sortedCategories[0]?.label ?? null,
    },
    bills: {
      activeCount: activeExpenseRecurring.length,
      installmentsCount,
      totalMonthlyAmount,
      nextItem: computedBills[0] ?? null,
    },
    budget: {
      budgetRatio,
      remainingBudget,
      isOverBudget,
      tightestCategory,
      warningOrOverCount,
    },
    cashflow: {
      net: cashflowNet,
      savingRatePercent,
    },
    goals: {
      totalGoalsCount: savingsGoals.length,
      activeGoalsCount: activeGoals.length,
      totalSaved,
      totalTarget,
      featuredGoal,
    },
    debts: {
      ...debtSummary,
      soonestItem,
    },
    wallets: {
      walletCount: wallets.length,
      topWalletName: topWallet?.shortName || topWallet?.name || 'Dompet',
      topWalletSharePercent,
    },
    creditCards: {
      count: ccTotals.creditCardCount,
      totalDebt: ccTotals.totalDebt,
      totalLimit: ccTotals.totalLimit,
      availableLimit: ccTotals.totalAvailableLimit,
      nextDue: ccDueCandidates[0] ?? null,
    },
  };
}
