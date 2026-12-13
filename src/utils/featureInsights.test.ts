import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBudgetAllocationSegments,
  computeBudgetDailySafe,
  computeCategoryDonutSegments,
  computeDebtRatioSplit,
  computeGoalInsights,
  parseGoalDeadlineMonthsRemaining,
} from './featureInsights';

test('computeBudgetDailySafe returns exact daily safe allowance and clamped zero when over budget', () => {
  const safe = computeBudgetDailySafe(4500000, 900000, 6);
  assert.equal(safe.remainingTotal, 3600000);
  assert.equal(safe.safePerDay, 600000);
  assert.equal(safe.usagePct, 20);

  const over = computeBudgetDailySafe(1000000, 1250000, 5);
  assert.equal(over.remainingTotal, -250000);
  assert.equal(over.safePerDay, 0);
  assert.equal(over.usagePct, 125);
});

test('computeBudgetAllocationSegments sorts highest spend first and assigns semantic alert colors', () => {
  const segments = computeBudgetAllocationSegments(
    [
      { categoryId: 'coffee', label: 'Kopi', emoji: '☕', spent: 200000, limit: 500000, percent: 40, status: 'safe' },
      { categoryId: 'bills', label: 'Tagihan', emoji: '🧾', spent: 900000, limit: 800000, percent: 113, status: 'over' },
      { categoryId: 'food', label: 'Makanan', emoji: '🍜', spent: 420000, limit: 500000, percent: 84, status: 'warning' },
      { categoryId: 'empty', label: 'Lainnya', emoji: '📦', spent: 0, limit: 100000, percent: 0, status: 'safe' },
    ],
    2000000
  );

  assert.equal(segments.length, 3);
  assert.equal(segments[0].categoryId, 'bills');
  assert.equal(segments[0].color, '#F26D6D');
  assert.equal(segments[1].categoryId, 'food');
  assert.equal(segments[1].color, '#FBBF24');
});

test('parseGoalDeadlineMonthsRemaining and computeGoalInsights estimate monthly saving pace', () => {
  assert.equal(parseGoalDeadlineMonthsRemaining('Mei 2027', 2026, 10), 6);
  assert.equal(parseGoalDeadlineMonthsRemaining('Fleksibel', 2026, 10), null);

  const insight = computeGoalInsights({
    id: 'g1',
    title: 'Dana Darurat',
    emoji: '🛡️',
    currentAmount: 9000000,
    targetAmount: 15000000,
    deadlineLabel: 'Mei 2027',
    accentColor: '#22C55E',
  });

  assert.equal(insight.percent, 60);
  assert.equal(insight.remainingAmount, 6000000);
  assert.equal(insight.isReached, false);
  assert.equal(insight.monthsRemainingEstimate, 6);
  assert.equal(insight.suggestedMonthlySave, 1000000);
});

test('computeDebtRatioSplit computes proportional split and net position accurately', () => {
  const split = computeDebtRatioSplit(250000, 750000);
  assert.equal(split.hutangPct, 25);
  assert.equal(split.piutangPct, 75);
  assert.equal(split.netPosition, 500000);
  assert.equal(split.dominantSide, 'piutang');

  const zero = computeDebtRatioSplit(0, 0);
  assert.equal(zero.hutangPct, 50);
  assert.equal(zero.piutangPct, 50);
  assert.equal(zero.dominantSide, 'balanced');
});

test('computeCategoryDonutSegments distributes SVG circumferences proportionally', () => {
  const segments = computeCategoryDonutSegments(
    [
      { id: 'food', label: 'Makanan', emoji: '🍜', spent: 600000 },
      { id: 'transport', label: 'Transportasi', emoji: '🚆', spent: 300000 },
      { id: 'empty', label: 'Belanja', emoji: '🛒', spent: 0 },
    ],
    900000,
    44
  );

  assert.equal(segments.length, 2);
  assert.equal(segments[0].percent, 67);
  assert.equal(segments[1].percent, 33);
  assert.equal(segments[0].dashOffset, 0);
  assert.ok(segments[1].dashOffset < 0);
});
