import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_BUDGET_LIMIT, INITIAL_TRANSACTIONS } from '../data/mockFinance.ts';
import type { MonthlySummary, RecurringItem } from '../types/finance.ts';
import { computeSmartBudgetForecast } from './budgetForecast.ts';

const baseSummary: MonthlySummary = {
  totalBalance: 14850000,
  monthlyExpense: 900000,
  monthlyIncome: 8500000,
  monthlyBudget: INITIAL_BUDGET_LIMIT,
  previousMonthDelta: 7600000,
  dailySafeSpend: 1800000,
  netWorth: 14850000,
};

const history = [
  { month: 'Jun', income: 7800000, expense: 3200000 },
  { month: 'Jul', income: 8100000, expense: 3900000 },
  { month: 'Agu', income: 8200000, expense: 3450000 },
  { month: 'Sep', income: 8500000, expense: 4100000 },
  { month: 'Okt', income: 8500000, expense: 3150000 },
];

test('computeSmartBudgetForecast returns on_track status and predicts remaining end-of-month balance', () => {
  const result = computeSmartBudgetForecast({
    summary: baseSummary,
    transactions: INITIAL_TRANSACTIONS,
    historicalMonths: history,
    recurringItems: [],
    currentDayOfMonth: 29,
    totalDaysInMonth: 30,
  });

  assert.equal(result.status, 'on_track');
  assert.equal(result.actualSpent, 900000);
  assert.equal(result.remainingDays, 1);
  assert.ok(result.projectedTotalExpense > result.actualSpent);
  assert.ok(result.projectedTotalExpense < baseSummary.monthlyBudget);
  assert.equal(
    result.predictedRemainingBalance,
    baseSummary.totalBalance - (result.projectedTotalExpense - result.actualSpent)
  );
  assert.ok(result.predictedRemainingBudget > 0);
  assert.ok(result.chartPoints.length >= 4);
  const lastPoint = result.chartPoints[result.chartPoints.length - 1];
  assert.equal(lastPoint.projectedCumulative, result.projectedTotalExpense);
});

test('computeSmartBudgetForecast detects over_budget risk when current pace exceeds monthly budget', () => {
  const highSpendSummary: MonthlySummary = {
    ...baseSummary,
    monthlyExpense: 4200000,
    monthlyBudget: 4500000,
  };

  const result = computeSmartBudgetForecast({
    summary: highSpendSummary,
    transactions: INITIAL_TRANSACTIONS,
    historicalMonths: history,
    recurringItems: [],
    currentDayOfMonth: 15,
    totalDaysInMonth: 30,
  });

  assert.equal(result.status, 'over_budget');
  assert.ok(result.projectedTotalExpense > highSpendSummary.monthlyBudget);
  assert.ok(result.predictedRemainingBudget < 0);
  assert.ok(result.recommendedDailyCap < 30000);
});

test('computeSmartBudgetForecast includes active recurring bills due later in the month', () => {
  const recurringDueOnDay30: RecurringItem[] = [
    {
      id: 'rec-test',
      title: 'Tagihan Listrik',
      amount: 500000,
      type: 'expense',
      cycle: 'Bulanan',
      nextDueDateISO: '2026-11-30',
      categoryId: 'bills',
      walletId: 'bca',
      emoji: '⚡',
      isActive: true,
    },
    {
      id: 'rec-inactive',
      title: 'Nonaktif',
      amount: 200000,
      type: 'expense',
      cycle: 'Bulanan',
      nextDueDateISO: '2026-11-30',
      categoryId: 'bills',
      walletId: 'bca',
      emoji: '🔌',
      isActive: false,
    },
  ];

  const withBills = computeSmartBudgetForecast({
    summary: baseSummary,
    transactions: INITIAL_TRANSACTIONS,
    historicalMonths: history,
    recurringItems: recurringDueOnDay30,
    currentDayOfMonth: 28,
    totalDaysInMonth: 30,
  });

  const withoutBills = computeSmartBudgetForecast({
    summary: baseSummary,
    transactions: INITIAL_TRANSACTIONS,
    historicalMonths: history,
    recurringItems: [],
    currentDayOfMonth: 28,
    totalDaysInMonth: 30,
  });

  assert.equal(withBills.upcomingBillsTotal, 500000);
  assert.equal(
    withBills.projectedTotalExpense - withoutBills.projectedTotalExpense,
    500000
  );
});

import { buildHistoricalMonthsFromTransactions } from './budgetForecast.ts';

test('buildHistoricalMonthsFromTransactions aggregates prior months from actual transactions and excludes transfers', () => {
  const ref = new Date(2026, 11, 8); // Dec 8, 2026 -> Jul..Nov
  const sampleTxs = [
    {
      ...INITIAL_TRANSACTIONS[0],
      id: 'h-nov-exp',
      type: 'expense' as const,
      amount: 120000,
      dateISO: '2026-11-12T10:00:00',
      includeInReport: true,
    },
    {
      ...INITIAL_TRANSACTIONS[0],
      id: 'h-nov-trf',
      type: 'transfer' as const,
      amount: 500000,
      dateISO: '2026-11-15T10:00:00',
      includeInReport: false,
    },
    {
      ...INITIAL_TRANSACTIONS[3],
      id: 'h-oct-inc',
      type: 'income' as const,
      amount: 8500000,
      dateISO: '2026-10-28T09:00:00',
      includeInReport: true,
    },
  ];

  const months = buildHistoricalMonthsFromTransactions(sampleTxs, 5, ref, 'Indonesia');
  assert.equal(months.length, 5);
  assert.deepEqual(
    months.map((m) => m.month),
    ['Jul', 'Agu', 'Sep', 'Okt', 'Nov']
  );
  assert.equal(months[3].income, 8500000);
  assert.equal(months[3].expense, 0);
  assert.equal(months[4].expense, 120000);
  assert.equal(months[4].income, 0);
});

test('computeSmartBudgetForecast ignores zero-only historical months when estimating daily burn rate', () => {
  const emptyHistory = [
    { month: 'Jul', income: 0, expense: 0, daysInMonth: 31 },
    { month: 'Agu', income: 0, expense: 0, daysInMonth: 31 },
  ];
  const result = computeSmartBudgetForecast({
    summary: baseSummary,
    transactions: INITIAL_TRANSACTIONS,
    historicalMonths: emptyHistory,
    recurringItems: [],
    currentDayOfMonth: 10,
    totalDaysInMonth: 31,
  });

  assert.equal(result.historicalAvgMonthlySpend, 900000);
  assert.equal(result.currentDailyBurnRate, 90000);
});

