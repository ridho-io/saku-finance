import test from 'node:test';
import assert from 'node:assert/strict';
import type { Transaction } from '../types/finance';
import {
  countActiveAdvancedFilters,
  createDefaultTransactionFilter,
  filterTransactions,
  formatMonthKeyLabel,
  shiftMonthKey,
} from './transactionFilters';

const SAMPLE_TXS: Transaction[] = [
  {
    id: '1',
    title: 'Kopi Pagi',
    amount: 24000,
    type: 'expense',
    categoryId: 'coffee',
    categoryLabel: 'Kopi & Camilan',
    categoryEmoji: '☕',
    walletId: 'gopay',
    walletName: 'GoPay',
    walletColor: '#10B981',
    dateISO: '2026-11-29T08:00:00',
    includeInReport: true,
  },
  {
    id: '2',
    title: 'Gaji November',
    amount: 8500000,
    type: 'income',
    categoryId: 'salary',
    categoryLabel: 'Gaji',
    categoryEmoji: '💼',
    walletId: 'mandiri',
    walletName: 'Mandiri',
    walletColor: '#EAB308',
    dateISO: '2026-11-28T09:00:00',
    includeInReport: true,
  },
  {
    id: '3',
    title: 'Top Up GoPay',
    amount: 250000,
    type: 'transfer',
    categoryId: 'transfer',
    categoryLabel: 'Transfer',
    categoryEmoji: '⇄',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    toWalletId: 'gopay',
    toWalletName: 'GoPay',
    dateISO: '2026-11-21T10:00:00',
    includeInReport: false,
  },
  {
    id: '4',
    title: 'Tagihan Internet Oktober',
    amount: 349000,
    type: 'expense',
    categoryId: 'bills',
    categoryLabel: 'Tagihan',
    categoryEmoji: '🧾',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-10-18T11:00:00',
    includeInReport: true,
  },
];

test('formatMonthKeyLabel and shiftMonthKey format Indonesian months accurately', () => {
  assert.equal(formatMonthKeyLabel('2026-11'), 'November 2026');
  assert.equal(formatMonthKeyLabel('2026-11', true), 'Nov 2026');
  assert.equal(shiftMonthKey('2026-11', 1), '2026-12');
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
});

test('default filter scopes transactions strictly to active month (2026-11)', () => {
  const base = createDefaultTransactionFilter('2026-11', '2026-11-29');
  const novemberOnly = filterTransactions(SAMPLE_TXS, base, '2026-11-29');
  assert.deepEqual(
    novemberOnly.map((t) => t.id),
    ['1', '2', '3']
  );

  const octoberOnly = filterTransactions(SAMPLE_TXS, { ...base, monthKey: '2026-10' }, '2026-11-29');
  assert.deepEqual(
    octoberOnly.map((t) => t.id),
    ['4']
  );
});

test('filterTransactions handles type, multi-wallet (including transfer target), category, and date modes', () => {
  const base = createDefaultTransactionFilter('2026-11', '2026-11-29');

  const expensesOnly = filterTransactions(SAMPLE_TXS, { ...base, type: 'expense' }, '2026-11-29');
  assert.deepEqual(expensesOnly.map((t) => t.id), ['1']);

  const gopayAllTime = filterTransactions(
    SAMPLE_TXS,
    {
      ...base,
      dateMode: 'all',
      walletIds: ['gopay'],
    },
    '2026-11-29'
  );
  assert.deepEqual(gopayAllTime.map((t) => t.id), ['1', '3']);

  const todayOnly = filterTransactions(SAMPLE_TXS, { ...base, dateMode: 'day' }, '2026-11-29');
  assert.deepEqual(todayOnly.map((t) => t.id), ['1']);

  const weekOnly = filterTransactions(SAMPLE_TXS, { ...base, dateMode: 'week' }, '2026-11-29');
  assert.deepEqual(weekOnly.map((t) => t.id), ['1', '2']);

  const customRange = filterTransactions(
    SAMPLE_TXS,
    {
      ...base,
      dateMode: 'custom',
      customStartDate: '2026-10-01',
      customEndDate: '2026-10-31',
    },
    '2026-11-29'
  );
  assert.deepEqual(customRange.map((t) => t.id), ['4']);
});

test('countActiveAdvancedFilters ignores default month and counts wallet/category/date changes', () => {
  const base = createDefaultTransactionFilter('2026-11', '2026-11-29');
  assert.equal(countActiveAdvancedFilters(base, '2026-11'), 0);
  assert.equal(countActiveAdvancedFilters({ ...base, walletIds: ['bca'], categoryIds: ['food'] }, '2026-11'), 2);
  assert.equal(countActiveAdvancedFilters({ ...base, monthKey: '2026-12' }, '2026-11'), 1);
});
