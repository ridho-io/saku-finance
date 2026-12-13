import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATEGORIES,
  INITIAL_DEBTS,
  INITIAL_GOALS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
} from '../data/mockFinance';
import {
  computeCategoryBudgets,
  computeDebtSummary,
  computeStreakProfile,
  normalizeDateTimeISO,
  toDateTimeLocalValue,
} from './financeModules';

test('normalizeDateTimeISO parses datetime-local strings cleanly', () => {
  assert.equal(normalizeDateTimeISO('2026-11-28T14:30'), '2026-11-28T14:30:00');
  assert.equal(normalizeDateTimeISO('2026-11-29T08:15:45'), '2026-11-29T08:15:45');
  assert.equal(normalizeDateTimeISO('invalid-date', '2026-11-29T08:15:00'), '2026-11-29T08:15:00');
  assert.equal(toDateTimeLocalValue('2026-11-28T14:30:00'), '2026-11-28T14:30');
});

test('computeCategoryBudgets calculates spent totals and warning/over thresholds', () => {
  const result = computeCategoryBudgets(
    CATEGORIES,
    { food: 50000 },
    INITIAL_TRANSACTIONS
  );
  const food = result.find((r) => r.categoryId === 'food');
  assert.ok(food);
  assert.equal(food.limit, 50000);
  assert.equal(food.spent, 38000);
  assert.equal(food.percent, 76);
  assert.equal(food.status, 'safe');

  const highSpent = computeCategoryBudgets(
    CATEGORIES,
    { food: 40000 },
    INITIAL_TRANSACTIONS
  );
  const warningFood = highSpent.find((r) => r.categoryId === 'food');
  assert.equal(warningFood?.status, 'warning');
});

test('computeDebtSummary totals unsettled hutang and piutang', () => {
  const summary = computeDebtSummary(INITIAL_DEBTS);
  assert.equal(summary.totalPiutang, 350000);
  assert.equal(summary.totalHutang, 125000);
  assert.equal(summary.netBalance, 225000);
  assert.equal(summary.activeCount, 2);

  const settledSummary = computeDebtSummary([
    ...INITIAL_DEBTS.map((d) => ({ ...d, isSettled: true })),
  ]);
  assert.equal(settledSummary.activeCount, 0);
  assert.equal(settledSummary.netBalance, 0);
});

test('computeStreakProfile computes stage evolution and free badges', () => {
  const stage1 = computeStreakProfile(1, 500000, 4500000, 2, 2, 5);
  assert.equal(stage1.level, 1);
  assert.equal(stage1.stageName, 'Telur Baru');
  assert.equal(stage1.healthLabel, 'Belum cukup data');
  assert.equal(stage1.nextStageLabel, 'Mulai Retak');
  assert.equal(stage1.daysToNextStage, 2);

  const stage3 = computeStreakProfile(
    14,
    900000,
    4500000,
    INITIAL_TRANSACTIONS.length,
    INITIAL_GOALS.length,
    INITIAL_WALLETS.length
  );
  assert.equal(stage3.level, 3);
  assert.equal(stage3.stageName, 'Naga Muda');
  assert.equal(stage3.healthLabel, 'Terjaga');
  assert.equal(stage3.badges.find((b) => b.id === 'badge-14')?.unlocked, true);
  assert.equal(stage3.badges.find((b) => b.id === 'badge-30')?.unlocked, false);
});
