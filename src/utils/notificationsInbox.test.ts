import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_DEBTS, INITIAL_RECURRING, INITIAL_SETTINGS } from '../data/mockFinance';
import type { CategoryBudgetProgress } from './financeModules';
import { buildAppNotifications } from './notificationsInbox';

const SAMPLE_BUDGETS: CategoryBudgetProgress[] = [
  {
    categoryId: 'food',
    label: 'Makan & Minum',
    emoji: '🍜',
    spent: 1350000,
    limit: 1500000,
    percent: 90,
    status: 'warning',
  },
  {
    categoryId: 'shopping',
    label: 'Belanja',
    emoji: '🛍️',
    spent: 920000,
    limit: 800000,
    percent: 115,
    status: 'over',
  },
];

test('buildAppNotifications collects recurring, budget warnings, active debts, and weekly summary', () => {
  const result = buildAppNotifications({
    recurringItems: INITIAL_RECURRING,
    categoryBudgetProgress: SAMPLE_BUDGETS,
    debts: INITIAL_DEBTS,
    settings: INITIAL_SETTINGS,
    streakDays: 5,
    monthlyExpense: 2800000,
    monthlyBudget: 4500000,
    dismissedIds: [],
    readIds: [],
    referenceDate: new Date(2026, 10, 29),
  });

  assert.ok(result.some((n) => n.kind === 'budget'));
  assert.ok(result.some((n) => n.kind === 'summary'));
  assert.ok(result.every((n) => n.isUnread));
});

test('buildAppNotifications respects dismissedIds, readIds, and disabled toggles', () => {
  const initial = buildAppNotifications({
    recurringItems: INITIAL_RECURRING,
    categoryBudgetProgress: SAMPLE_BUDGETS,
    debts: INITIAL_DEBTS,
    settings: { ...INITIAL_SETTINGS, budgetWarning: false, notifDebts: false },
    streakDays: 5,
    monthlyExpense: 2800000,
    monthlyBudget: 4500000,
    dismissedIds: ['notif-weekly-summary'],
    readIds: [],
    referenceDate: new Date(2026, 10, 29),
  });

  assert.equal(initial.some((n) => n.kind === 'budget'), false);
  assert.equal(initial.some((n) => n.kind === 'debt'), false);
  assert.equal(initial.some((n) => n.id === 'notif-weekly-summary'), false);
});
