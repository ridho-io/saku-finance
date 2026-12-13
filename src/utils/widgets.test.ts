import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLiveWidgetData,
  parsePinnedWidgetIds,
  serializePinnedWidgetIds,
  togglePinnedWidgetId,
  WIDGET_CATALOG,
} from './widgets';

test('parsePinnedWidgetIds handles defaults, filtering, and empty strings cleanly', () => {
  assert.deepEqual(parsePinnedWidgetIds(undefined), ['nw', 'sp', 'sf', 'nd']);
  assert.deepEqual(parsePinnedWidgetIds(''), []);
  assert.deepEqual(parsePinnedWidgetIds('nw,invalid,cf,nw'), ['nw', 'cf']);
});

test('togglePinnedWidgetId toggles pins and stays well under 48-char Firestore limit', () => {
  const afterRemove = togglePinnedWidgetId('nw,sp,sf', 'sp');
  assert.equal(afterRemove, 'nw,sf');
  const afterAdd = togglePinnedWidgetId(afterRemove, 'wl');
  assert.equal(afterAdd, 'nw,sf,wl');

  const all = serializePinnedWidgetIds(WIDGET_CATALOG.map((w) => w.id));
  assert.ok(all.length <= 48);
  assert.equal(all, 'nw,sp,sf,nd,wl,cf');
});

test('buildLiveWidgetData computes net worth, safe spend, and next due accurately', () => {
  const snapshot = buildLiveWidgetData({
    summary: {
      totalBalance: 300000,
      monthlyExpense: 0,
      monthlyIncome: 1500000,
      monthlyBudget: 0,
      previousMonthDelta: 0,
      dailySafeSpend: 0,
      netWorth: 300000,
    },
    wallets: [
      {
        id: 'bca',
        name: 'BCA',
        shortName: 'BCA',
        type: 'bank',
        balance: 300000,
        accentColor: '#22C55E',
        cardGradient: '',
        textColor: 'light',
        monthlyIn: 0,
        monthlyOut: 0,
        emoji: 'card',
      },
    ],
    transactions: [],
    recurringItems: [
      {
        id: 'rec-internet',
        title: 'Internet',
        amount: 200000,
        type: 'expense',
        cycle: 'Bulanan',
        nextDueDateISO: '2026-12-12',
        categoryId: 'bills',
        walletId: 'bca',
        emoji: 'wifi',
        isActive: true,
      },
    ],
    savingsGoals: [
      {
        id: 'g-1',
        title: 'Dana Darurat',
        emoji: 'shield',
        targetAmount: 1000000,
        currentAmount: 400000,
        deadlineLabel: 'Des 2026',
        accentColor: '#D2FC2B',
      },
    ],
    assets: [
      {
        id: 'a-1',
        name: 'Emas',
        category: 'gold',
        emoji: 'gold',
        purchaseValue: 500000,
        currentValue: 600000,
      },
    ],
    debts: [
      {
        id: 'd-1',
        person: 'Budi',
        kind: 'hutang',
        amount: 100000,
        dueDateLabel: 'Besok',
        isSettled: false,
      },
    ],
    language: 'Indonesia',
    todayKey: '2026-12-10',
  });

  assert.equal(snapshot.netWorth, 800000); // 300k wallet + 600k asset - 100k debt
  assert.equal(snapshot.hasMonthSpending, false);
  assert.equal(snapshot.hasBudgetConfigured, false);
  assert.equal(snapshot.nextDue?.title, 'Internet');
  assert.equal(snapshot.nextDue?.daysLeft, 2);
  assert.equal(snapshot.featuredGoalPct, 40);
});
