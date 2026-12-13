import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATEGORIES,
  INITIAL_DEBTS,
  INITIAL_GOALS,
  INITIAL_RECURRING,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
} from '../data/mockFinance';
import { computeCategoryBudgets } from './financeModules';
import { buildHomeInsightsData, formatDueCountdownLabel } from './homeInsights';

const SAMPLE_SUMMARY = {
  totalBalance: 14850000,
  monthlyExpense: 1440000,
  monthlyIncome: 8500000,
  monthlyBudget: 4500000,
  previousMonthDelta: 600000,
  dailySafeSpend: 150000,
  netWorth: 14850000,
};

const TEST_RECURRING = [
  { ...INITIAL_RECURRING[0], nextDueDateISO: '2026-12-12' },
  { ...INITIAL_RECURRING[1], nextDueDateISO: '2026-12-15' },
  { ...INITIAL_RECURRING[2], nextDueDateISO: '2026-12-28' },
  { ...INITIAL_RECURRING[3], nextDueDateISO: '2026-12-08' },
];

test('buildHomeInsightsData highlights upcoming cicilan installment with countdown & progress', () => {
  const result = buildHomeInsightsData({
    summary: SAMPLE_SUMMARY,
    transactions: INITIAL_TRANSACTIONS,
    wallets: INITIAL_WALLETS,
    recurringItems: TEST_RECURRING,
    categoryBudgetProgress: computeCategoryBudgets(CATEGORIES, {}, INITIAL_TRANSACTIONS),
    savingsGoals: INITIAL_GOALS,
    debts: INITIAL_DEBTS,
    referenceDate: new Date(2026, 11, 6), // 6 Des 2026 -> rec-4 due 8 Des (2 days away)
  });

  assert.equal(result.bills.activeCount, 3);
  assert.equal(result.bills.installmentsCount, 1);
  assert.ok(result.bills.nextItem);
  assert.equal(result.bills.nextItem.itemId, 'rec-4');
  assert.equal(result.bills.nextItem.daysUntilDue, 2);
  assert.equal(result.bills.nextItem.installmentProgressLabel, '3/6');
  assert.equal(result.bills.nextItem.isUrgent, true);
  assert.equal(result.bills.nextItem.walletName, 'Mandiri');
  assert.equal(formatDueCountdownLabel(0), 'Hari ini');
  assert.equal(formatDueCountdownLabel(1), 'Besok');
  assert.equal(formatDueCountdownLabel(2), '2 hari lagi');
});

test('buildHomeInsightsData computes saving rate, tightest budget category, goals, debts, and wallet share', () => {
  const result = buildHomeInsightsData({
    summary: SAMPLE_SUMMARY,
    transactions: INITIAL_TRANSACTIONS,
    wallets: INITIAL_WALLETS,
    recurringItems: INITIAL_RECURRING,
    categoryBudgetProgress: computeCategoryBudgets(CATEGORIES, {}, INITIAL_TRANSACTIONS),
    savingsGoals: INITIAL_GOALS,
    debts: INITIAL_DEBTS,
    referenceDate: new Date(2026, 11, 6),
  });

  assert.equal(result.cashflow.net, 7060000);
  assert.equal(result.cashflow.savingRatePercent, 83);

  assert.ok(result.budget.tightestCategory);
  assert.equal(result.budget.tightestCategory.categoryId, 'shopping');
  assert.equal(result.budget.tightestCategory.percent, 53);

  assert.equal(result.goals.totalGoalsCount, 2);
  assert.ok(result.goals.featuredGoal);
  assert.equal(result.goals.featuredGoal.id, 'goal-1');
  assert.equal(result.goals.featuredGoal.percent, 50);

  assert.equal(result.debts.activeCount, 2);
  assert.equal(result.debts.totalPiutang, 350000);
  assert.equal(result.debts.totalHutang, 125000);
  assert.equal(result.debts.netBalance, 225000);

  assert.equal(result.wallets.walletCount, 5);
  assert.equal(result.wallets.topWalletName, 'Mandiri');
  assert.equal(result.wallets.topWalletSharePercent, 43);
});
