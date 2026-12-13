import test from 'node:test';
import assert from 'node:assert/strict';
import type { RecurringItem, Transaction } from '../types/finance';
import { buildMonthCalendarSummary, getCalendarDayAgenda } from './financialCalendar';

const SAMPLE_TXS: Transaction[] = [
  {
    id: 't1',
    title: 'Kopi Pagi',
    amount: 24000,
    type: 'expense',
    categoryId: 'coffee',
    categoryLabel: 'Kopi',
    categoryEmoji: '☕',
    walletId: 'gopay',
    walletName: 'GoPay',
    walletColor: '#10B981',
    dateISO: '2026-12-07T08:00:00',
    includeInReport: true,
  },
  {
    id: 't2',
    title: 'Gaji Proyek',
    amount: 2500000,
    type: 'income',
    categoryId: 'freelance',
    categoryLabel: 'Proyek',
    categoryEmoji: '✨',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-12-07T10:30:00',
    includeInReport: true,
  },
  {
    id: 't3',
    title: 'Belanja Bulan Lalu',
    amount: 120000,
    type: 'expense',
    categoryId: 'shopping',
    categoryLabel: 'Belanja',
    categoryEmoji: '🛒',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-11-25T12:00:00',
    includeInReport: true,
  },
];

const SAMPLE_BILLS: RecurringItem[] = [
  {
    id: 'r1',
    title: 'Internet Wi-Fi',
    amount: 349000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: '2026-12-10',
    categoryId: 'bills',
    walletId: 'bca',
    emoji: '📶',
    isActive: true,
  },
  {
    id: 'r2',
    title: 'Nonaktif',
    amount: 100000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: '2026-12-10',
    categoryId: 'bills',
    walletId: 'bca',
    emoji: '⏸️',
    isActive: false,
  },
];

test('buildMonthCalendarSummary groups daily cashflow and scheduled bills strictly for selected month', () => {
  const summary = buildMonthCalendarSummary(2026, 11, SAMPLE_TXS, SAMPLE_BILLS);
  assert.equal(summary.monthKey, '2026-12');
  assert.equal(summary.monthIncome, 2500000);
  assert.equal(summary.monthExpense, 24000);
  assert.equal(summary.monthScheduledBills, 349000);
  assert.equal(summary.activeDaysCount, 2);

  assert.equal(summary.days['2026-12-07'].incomeTotal, 2500000);
  assert.equal(summary.days['2026-12-07'].expenseTotal, 24000);
  assert.equal(summary.days['2026-12-10'].dueBillsCount, 1);
  assert.equal(summary.days['2026-12-10'].dueBillsTotal, 349000);
});

test('getCalendarDayAgenda returns sorted transactions and due bills for a specific date', () => {
  const agenda7 = getCalendarDayAgenda('2026-12-07', SAMPLE_TXS, SAMPLE_BILLS);
  assert.equal(agenda7.transactions.length, 2);
  assert.equal(agenda7.transactions[0].id, 't2');
  assert.equal(agenda7.dayIncome, 2500000);
  assert.equal(agenda7.dayExpense, 24000);

  const agenda10 = getCalendarDayAgenda('2026-12-10', SAMPLE_TXS, SAMPLE_BILLS);
  assert.equal(agenda10.bills.length, 1);
  assert.equal(agenda10.dayBillsTotal, 349000);

  // Future month projection for monthly recurring item
  const janAgenda = getCalendarDayAgenda('2027-01-10', SAMPLE_TXS, SAMPLE_BILLS);
  assert.equal(janAgenda.bills.length, 1);
});
