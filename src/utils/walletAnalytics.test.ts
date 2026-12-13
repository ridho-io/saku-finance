import test from 'node:test';
import assert from 'node:assert/strict';
import type { Transaction, Wallet } from '../types/finance';
import { buildWallet30DayStats, computeWalletPeriodTotals } from './walletAnalytics';

const SAMPLE_WALLET: Wallet = {
  id: 'bca',
  name: 'BCA Tahapan Xpresi',
  shortName: 'BCA',
  type: 'bank',
  balance: 1945000,
  accentColor: '#22C55E',
  cardGradient: '',
  textColor: 'light',
  monthlyIn: 0,
  monthlyOut: 55000,
  emoji: '🏦',
};

const SAMPLE_TXS: Transaction[] = [
  {
    id: 't1',
    title: 'Makanan',
    amount: 15000,
    type: 'expense',
    categoryId: 'food',
    categoryLabel: 'Makanan',
    categoryEmoji: '🍔',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-11-29T21:23:00',
    includeInReport: true,
  },
  {
    id: 't2',
    title: 'Makanan',
    amount: 40000,
    type: 'expense',
    categoryId: 'food',
    categoryLabel: 'Makanan',
    categoryEmoji: '🍔',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: '2026-11-28T05:59:00',
    includeInReport: true,
  },
  {
    id: 't3',
    title: 'Transfer Masuk',
    amount: 100000,
    type: 'transfer',
    categoryId: 'transfer',
    categoryLabel: 'Transfer',
    categoryEmoji: '⇄',
    walletId: 'mandiri',
    walletName: 'Mandiri',
    walletColor: '#EAB308',
    toWalletId: 'bca',
    toWalletName: 'BCA',
    dateISO: '2026-11-26T10:00:00',
    includeInReport: false,
  },
];

test('buildWallet30DayStats reconstructs 30-day series and 30-day delta accurately', () => {
  const stats = buildWallet30DayStats(SAMPLE_WALLET, SAMPLE_TXS, '2026-11-29');
  assert.equal(stats.series.length, 30);
  assert.equal(stats.endLabel, 'Hari ini');
  assert.equal(stats.series[29].balance, 1945000);
  // Before Nov 26 (+100k), Nov 28 (-40k), Nov 29 (-15k) => +45k net over 30 days => starting balance 1.900.000
  assert.equal(stats.delta30Days, 45000);
  assert.equal(stats.series[0].balance, 1900000);
});

test('computeWalletPeriodTotals computes incoming including inbound transfers and outgoing expenses', () => {
  const totals = computeWalletPeriodTotals('bca', SAMPLE_TXS);
  assert.equal(totals.incoming, 100000);
  assert.equal(totals.outgoing, 55000);
});
