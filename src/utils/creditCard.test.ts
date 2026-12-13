import assert from 'node:assert/strict';
import test from 'node:test';
import { CATEGORIES, INITIAL_SETTINGS } from '../data/mockFinance.ts';
import type { Transaction, Wallet } from '../types/finance.ts';
import { buildSavvyContextPayload } from './aiDraftParser.ts';
import { computeSmartBudgetForecast } from './budgetForecast.ts';
import {
  buildCreditCardReminders,
  computeCreditCardMetrics,
  computeCreditPortfolioTotals,
  computeCurrentStatementCycle,
  pickDefaultPaymentSourceWallet,
  resolveNextBillingDateISO,
} from './creditCard.ts';
import { buildMonthCalendarSummary, getCalendarDayAgenda } from './financialCalendar.ts';
import { computeMonthlySummary } from './formatters.ts';
import { buildAppNotifications } from './notificationsInbox.ts';
import {
  applyTransactionCreate,
  applyTransactionEdit,
  removeTransactionRecord,
  restoreDeletedTransaction,
} from './transactionOps.ts';
import { buildLiveWidgetData } from './widgets.ts';

function makeBankWallet(id = 'bank-1', balance = 10_000_000): Wallet {
  return {
    id,
    name: 'BCA Utama',
    shortName: 'BCA',
    type: 'bank',
    balance,
    accentColor: '#3B82F6',
    cardGradient: 'linear-gradient(135deg, #1D4ED8 0%, #0F172A 100%)',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: 'card',
  };
}

function makeCreditWallet(overrides: Partial<Wallet> = {}): Wallet {
  return {
    id: 'cc-1',
    name: 'BCA Everyday Card',
    shortName: 'BCA CC',
    type: 'credit',
    balance: 2_500_000,
    creditLimit: 10_000_000,
    statementDay: 20,
    dueDay: 5,
    accentColor: '#F59E0B',
    cardGradient: 'linear-gradient(135deg, #1F2937 0%, #0B1120 100%)',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: 'card',
    ...overrides,
  };
}

test('billing day clamping handles short months and statement cycles accurately', () => {
  const febNonLeap = resolveNextBillingDateISO(31, new Date(2026, 1, 10));
  assert.equal(febNonLeap, '2026-02-28');

  const febLeap = resolveNextBillingDateISO(31, new Date(2024, 1, 10));
  assert.equal(febLeap, '2024-02-29');

  const afterCutoff = resolveNextBillingDateISO(5, new Date(2026, 2, 10));
  assert.equal(afterCutoff, '2026-04-05');

  const cycleBefore = computeCurrentStatementCycle(20, new Date(2026, 2, 15));
  assert.equal(cycleBefore.cycleStartISO, '2026-02-21');
  assert.equal(cycleBefore.nextStatementISO, '2026-03-20');

  const cycleAfter = computeCurrentStatementCycle(20, new Date(2026, 2, 22));
  assert.equal(cycleAfter.cycleStartISO, '2026-03-21');
  assert.equal(cycleAfter.nextStatementISO, '2026-04-20');
});

test('computeCreditCardMetrics calculates utilization, overlimit, and current cycle spend', () => {
  const cc = makeCreditWallet({ balance: 8_500_000, creditLimit: 10_000_000, statementDay: 20, dueDay: 5 });
  const refDate = new Date(2026, 2, 18); // 2026-03-18 -> cycle 2026-02-21..2026-03-20
  const transactions: Transaction[] = [
    {
      id: 'tx-in-cycle',
      title: 'Belanja Grocery',
      amount: 1_200_000,
      type: 'expense',
      categoryId: 'food',
      categoryLabel: 'Makanan',
      categoryEmoji: 'food',
      walletId: 'cc-1',
      walletName: 'BCA CC',
      walletColor: '#F59E0B',
      dateISO: '2026-03-10T10:00:00',
      includeInReport: true,
    },
    {
      id: 'tx-prev-cycle',
      title: 'Belanja Siklus Lalu',
      amount: 900_000,
      type: 'expense',
      categoryId: 'shopping',
      categoryLabel: 'Belanja',
      categoryEmoji: 'shopping',
      walletId: 'cc-1',
      walletName: 'BCA CC',
      walletColor: '#F59E0B',
      dateISO: '2026-02-15T10:00:00',
      includeInReport: true,
    },
    {
      id: 'tx-payment',
      title: 'Bayar Tagihan',
      amount: 2_000_000,
      type: 'transfer',
      categoryId: 'transfer',
      categoryLabel: 'Transfer',
      categoryEmoji: 'transfer',
      walletId: 'bank-1',
      walletName: 'BCA',
      walletColor: '#3B82F6',
      toWalletId: 'cc-1',
      toWalletName: 'BCA CC',
      dateISO: '2026-03-12T10:00:00',
      includeInReport: false,
    },
  ];

  const metrics = computeCreditCardMetrics(cc, transactions, refDate);
  assert.equal(metrics.usedAmount, 8_500_000);
  assert.equal(metrics.availableLimit, 1_500_000);
  assert.equal(metrics.overLimitAmount, 0);
  assert.equal(metrics.utilizationPct, 85);
  assert.equal(metrics.utilizationStatus, 'warning');
  assert.equal(metrics.currentCycleSpend, 1_200_000);

  const over = computeCreditCardMetrics(makeCreditWallet({ balance: 11_250_000, creditLimit: 10_000_000 }), [], refDate);
  assert.equal(over.availableLimit, 0);
  assert.equal(over.overLimitAmount, 1_250_000);
  assert.equal(over.utilizationStatus, 'over');
});

test('credit card transaction arithmetic is signed and strictly invertible across create, edit, remove, and restore', () => {
  const bank = makeBankWallet('bank-1', 10_000_000);
  const cc = makeCreditWallet({ id: 'cc-1', balance: 2_000_000, creditLimit: 10_000_000 });

  // 1. Expense on credit card increases outstanding bill
  const expenseRes = applyTransactionCreate(
    [bank, cc],
    [],
    CATEGORIES,
    {
      type: 'expense',
      amount: 500_000,
      title: 'Makan Malam',
      categoryId: 'food',
      walletId: 'cc-1',
      dateISO: '2026-03-18T19:00:00',
      includeInReport: true,
    },
    'tx-cc-exp'
  );
  assert.equal(expenseRes.wallets.find((w: Wallet) => w.id === 'cc-1')?.balance, 2_500_000);
  assert.ok(expenseRes.created);

  // 2. Edit expense amount up -> increases CC bill accurately
  const editRes = applyTransactionEdit(
    expenseRes.wallets,
    expenseRes.transactions,
    CATEGORIES,
    expenseRes.created.id,
    {
      type: 'expense',
      amount: 800_000,
      title: 'Makan Malam',
      categoryId: 'food',
      walletId: 'cc-1',
      dateISO: '2026-03-18T19:00:00',
      includeInReport: true,
    }
  );
  assert.equal(editRes.wallets.find((w: Wallet) => w.id === 'cc-1')?.balance, 2_800_000);

  // 3. Pay bill via transfer from Bank -> CC decreases both Bank balance and CC bill
  const payRes = applyTransactionCreate(
    editRes.wallets,
    editRes.transactions,
    CATEGORIES,
    {
      type: 'transfer',
      amount: 1_500_000,
      title: 'Bayar Tagihan CC',
      categoryId: 'transfer',
      walletId: 'bank-1',
      toWalletId: 'cc-1',
      dateISO: '2026-03-19T10:00:00',
      includeInReport: false,
    },
    'tx-cc-pay'
  );
  assert.equal(payRes.wallets.find((w: Wallet) => w.id === 'bank-1')?.balance, 8_500_000);
  assert.equal(payRes.wallets.find((w: Wallet) => w.id === 'cc-1')?.balance, 1_300_000);
  assert.ok(payRes.created);

  // 4. Delete payment then undo restore brings balances back identically
  const removed = removeTransactionRecord(payRes.wallets, payRes.transactions, payRes.created.id);
  assert.equal(removed.wallets.find((w: Wallet) => w.id === 'bank-1')?.balance, 10_000_000);
  assert.equal(removed.wallets.find((w: Wallet) => w.id === 'cc-1')?.balance, 2_800_000);

  const restored = restoreDeletedTransaction(removed.wallets, removed.transactions, payRes.created);
  assert.equal(restored.wallets.find((w: Wallet) => w.id === 'bank-1')?.balance, 8_500_000);
  assert.equal(restored.wallets.find((w: Wallet) => w.id === 'cc-1')?.balance, 1_300_000);
});

test('computeMonthlySummary & buildLiveWidgetData exclude CC from liquid balance and subtract CC debt from netWorth', () => {
  const bank = makeBankWallet('bank-1', 12_000_000);
  const cc = makeCreditWallet({ id: 'cc-1', balance: 3_000_000 });

  const summary = computeMonthlySummary([bank, cc], [], 5_000_000);
  assert.equal(summary.totalBalance, 12_000_000);
  assert.equal(summary.totalCreditDebt, 3_000_000);
  assert.equal(summary.netWorth, 9_000_000);

  const widgetData = buildLiveWidgetData({
    wallets: [bank, cc],
    transactions: [],
    summary,
    recurringItems: [],
    savingsGoals: [],
    debts: [],
    assets: [],
  });
  assert.equal(widgetData.walletTotal, 12_000_000);
  assert.equal(widgetData.debtTotal, 3_000_000);
  assert.equal(widgetData.netWorth, 9_000_000);
  assert.equal(widgetData.primaryWallet?.id, 'bank-1');
});

test('calendar, reminders, notifications, AI context, and default payment picker integrate credit cards', () => {
  const bank = makeBankWallet('bank-1', 5_000_000);
  const cc = makeCreditWallet({ id: 'cc-1', balance: 8_500_000, creditLimit: 10_000_000, statementDay: 20, dueDay: 22 });

  const monthSummary = buildMonthCalendarSummary(2026, 2, [], [], [bank, cc]);
  assert.equal(monthSummary.days['2026-03-20']?.creditEventsCount, 1);
  assert.equal(monthSummary.days['2026-03-22']?.creditEventsCount, 1);

  const dueAgenda = getCalendarDayAgenda('2026-03-22', [], [], [bank, cc]);
  assert.equal(dueAgenda.creditEvents.length, 1);
  assert.equal(dueAgenda.creditEvents[0]?.eventKind, 'due');

  const refDate = new Date(2026, 2, 21); // H-1 before dueDay=22
  const reminders = buildCreditCardReminders([bank, cc], refDate);
  assert.equal(reminders.length, 1);
  assert.equal(reminders[0]?.daysUntilDue, 1);

  const notifs = buildAppNotifications({
    recurringItems: [],
    categoryBudgetProgress: [],
    debts: [],
    wallets: [bank, cc],
    settings: { ...INITIAL_SETTINGS, remindersEnabled: true },
    streakDays: 1,
    monthlyExpense: 0,
    monthlyBudget: 0,
    dismissedIds: [],
    readIds: [],
    referenceDate: refDate,
  });
  assert.equal(notifs.some((n) => n.kind === 'credit' && n.id.includes('due')), true);
  assert.equal(notifs.some((n) => n.kind === 'credit' && n.id.includes('limit')), true);

  const portfolio = computeCreditPortfolioTotals([bank, cc]);
  assert.equal(portfolio.creditCardCount, 1);
  assert.equal(portfolio.totalDebt, 8_500_000);
  assert.equal(portfolio.totalAvailableLimit, 1_500_000);

  const source = pickDefaultPaymentSourceWallet([cc, bank], cc.id);
  assert.equal(source?.id, 'bank-1');
  assert.equal(pickDefaultPaymentSourceWallet([cc], cc.id), null);

  const summary = computeMonthlySummary([bank, cc], [], 5_000_000);
  const forecast = computeSmartBudgetForecast({
    summary,
    transactions: [],
    historicalMonths: [],
  });

  const aiCtx = buildSavvyContextPayload({
    userName: 'Tester',
    streakDays: 3,
    todayISO: '2026-03-21T10:00:00',
    wallets: [bank, cc],
    transactions: [],
    recurringItems: [],
    savingsGoals: [],
    debts: [],
    monthlyIncome: 0,
    monthlyExpense: 0,
    monthlyBudget: 5_000_000,
    dailySafeSpend: 200_000,
    forecast,
  });
  assert.equal(aiCtx.totalBalance, 5_000_000);
  assert.equal(aiCtx.totalCreditDebt, 8_500_000);
  const ccEntry = aiCtx.wallets.find((w) => w.id === 'cc-1');
  assert.equal(ccEntry?.type, 'credit');
  assert.equal(ccEntry?.creditLimit, 10_000_000);
  assert.equal(ccEntry?.availableLimit, 1_500_000);
  assert.equal(ccEntry?.statementDay, 20);
  assert.equal(ccEntry?.dueDay, 22);
});
