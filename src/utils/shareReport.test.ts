import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShareableReportText, getTopExpenseCategory } from './shareReport';
import { computeStreakProfile } from './financeModules';
import { computeSmartBudgetForecast } from './budgetForecast';
import type { Transaction } from '../types/finance';

const SAMPLE_TXS: Transaction[] = [
  {
    id: 'a',
    title: 'Makan',
    amount: 300000,
    type: 'expense',
    categoryId: 'food',
    categoryLabel: 'Makanan',
    categoryEmoji: '🍜',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-11-28T12:00:00',
    includeInReport: true,
  },
  {
    id: 'b',
    title: 'Transport',
    amount: 100000,
    type: 'expense',
    categoryId: 'transport',
    categoryLabel: 'Transportasi',
    categoryEmoji: '🚗',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-11-29T08:00:00',
    includeInReport: true,
  },
];

test('getTopExpenseCategory picks highest expense category with share percent', () => {
  const top = getTopExpenseCategory(SAMPLE_TXS);
  assert.ok(top);
  assert.equal(top.label, 'Makanan');
  assert.equal(top.spent, 300000);
  assert.equal(top.sharePercent, 75);
});

test('buildShareableReportText respects hideAmounts privacy option', () => {
  const summary = {
    totalBalance: 14850000,
    monthlyExpense: 400000,
    monthlyIncome: 8500000,
    monthlyBudget: 4500000,
    previousMonthDelta: 8100000,
    dailySafeSpend: 2050000,
    netWorth: 14850000,
  };
  const forecast = computeSmartBudgetForecast({
    summary,
    transactions: SAMPLE_TXS,
    historicalMonths: [{ month: 'Okt', income: 8000000, expense: 3200000, daysInMonth: 31 }],
    recurringItems: [],
    currentDayOfMonth: 29,
    totalDaysInMonth: 30,
  });
  const streakProfile = computeStreakProfile(8, 400000, 4500000, 2, 1, 2);

  const visibleText = buildShareableReportText({
    userName: 'Romi',
    periodLabel: 'November 2026',
    summary,
    forecast,
    streakDays: 8,
    streakProfile,
    transactions: SAMPLE_TXS,
    hideAmounts: false,
  });
  assert.match(visibleText, /Rapor Keuangan Saku/);
  assert.match(visibleText, /Rp 8\.500\.000/);

  const hiddenText = buildShareableReportText({
    userName: 'Romi',
    periodLabel: 'November 2026',
    summary,
    forecast,
    streakDays: 8,
    streakProfile,
    transactions: SAMPLE_TXS,
    hideAmounts: true,
  });
  assert.doesNotMatch(hiddenText, /8\.500\.000/);
  assert.match(hiddenText, /Rp ••••••/);
});
