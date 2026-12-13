import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMonthlySummary,
  extractClipboardAmountDigits,
  formatIDR,
  getDateGroupLabel,
  groupTransactionsByDate,
  splitBalanceDecimals,
  splitBalanceDisplayParts,
  splitHeroBalance,
} from './formatters';
import type { Transaction, Wallet } from '../types/finance';

test('formatIDR formats Indonesian Rupiah with dots and optional signs', () => {
  assert.equal(formatIDR(3960000), 'Rp 3.960.000');
  assert.equal(formatIDR(20000, { showSign: true }), '+Rp 20.000');
  assert.equal(formatIDR(-40000, { showSign: true }), '-Rp 40.000');
  assert.equal(formatIDR(0), 'Rp 0');
});

test('splitHeroBalance separates trailing .000 for dual-tone typography', () => {
  assert.deepEqual(splitHeroBalance(3960000), { main: 'Rp 3.960', trailing: '.000' });
  assert.deepEqual(splitHeroBalance(14500), { main: 'Rp 14.500', trailing: '' });
});

test('splitBalanceDecimals omits trailing ,00 for whole IDR amounts while preserving non-zero cents', () => {
  assert.deepEqual(splitBalanceDecimals(14850000), {
    main: 'Rp 14.850',
    mutedThousands: '.000',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDecimals(14500), {
    main: 'Rp 14.500',
    mutedThousands: '',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDecimals(1945000.75), {
    main: 'Rp 1.945',
    mutedThousands: '.000',
    decimals: ',75',
  });
});

test('splitBalanceDisplayParts isolates 1-2 leading digits and keeps hundreds uniform without ,00', () => {
  assert.deepEqual(splitBalanceDisplayParts(10000000), {
    prefix: 'Rp ',
    leadDigits: '10',
    restMain: '.000',
    mutedThousands: '.000',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(14850000), {
    prefix: 'Rp ',
    leadDigits: '14',
    restMain: '.850',
    mutedThousands: '.000',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(6450000), {
    prefix: 'Rp ',
    leadDigits: '',
    restMain: '6.450',
    mutedThousands: '.000',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(14500), {
    prefix: 'Rp ',
    leadDigits: '',
    restMain: '14.500',
    mutedThousands: '',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(890000), {
    prefix: 'Rp ',
    leadDigits: '',
    restMain: '890',
    mutedThousands: '.000',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(125000000), {
    prefix: 'Rp ',
    leadDigits: '',
    restMain: '125.000',
    mutedThousands: '.000',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(-10500000), {
    prefix: '-Rp ',
    leadDigits: '10',
    restMain: '.500',
    mutedThousands: '.000',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(0), {
    prefix: 'Rp ',
    leadDigits: '',
    restMain: '0',
    mutedThousands: '',
    decimals: '',
  });
  assert.deepEqual(splitBalanceDisplayParts(14850000, 'USD'), {
    prefix: '$',
    leadDigits: '',
    restMain: '928',
    mutedThousands: '',
    decimals: '.13',
  });
});

test('extractClipboardAmountDigits parses formatted Rupiah and plain integers safely', () => {
  assert.equal(extractClipboardAmountDigits('Rp 125.000,00'), '125000');
  assert.equal(extractClipboardAmountDigits('Rp 45.500'), '45500');
  assert.equal(extractClipboardAmountDigits('0025000'), '25000');
  assert.equal(extractClipboardAmountDigits('tidak ada angka'), '');
});

test('getDateGroupLabel resolves Hari ini, Kemarin, and formatted dates', () => {
  assert.equal(getDateGroupLabel('2026-11-29T07:30:00', '2026-11-29'), 'Hari ini');
  assert.equal(getDateGroupLabel('2026-11-28T19:15:00', '2026-11-29'), 'Kemarin');
  assert.equal(getDateGroupLabel('2026-11-26T12:00:00', '2026-11-29'), 'Kamis, 26 Nov');
});

test('groupTransactionsByDate groups descending and calculates daily net excluding transfers', () => {
  const txs: Transaction[] = [
    {
      id: '1',
      title: 'Kopi',
      amount: 25000,
      type: 'expense',
      categoryId: 'food',
      categoryLabel: 'Makanan',
      categoryEmoji: '🍔',
      walletId: 'bca',
      walletName: 'BCA',
      walletColor: '#22C55E',
      dateISO: '2026-11-29T08:00:00',
      includeInReport: true,
    },
    {
      id: '2',
      title: 'Top up',
      amount: 100000,
      type: 'transfer',
      categoryId: 'transfer',
      categoryLabel: 'Transfer',
      categoryEmoji: '⇄',
      walletId: 'bca',
      walletName: 'BCA',
      walletColor: '#22C55E',
      toWalletId: 'gopay',
      toWalletName: 'GoPay',
      dateISO: '2026-11-29T09:00:00',
      includeInReport: false,
    },
  ];

  const grouped = groupTransactionsByDate(txs, '2026-11-29');
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].label, 'Hari ini');
  assert.equal(grouped[0].dailyNet, -25000);
  assert.equal(grouped[0].items[0].id, '2');
});

test('computeMonthlySummary calculates totals and daily safe budget accurately', () => {
  const wallets: Wallet[] = [
    {
      id: 'bca',
      name: 'BCA',
      shortName: 'BCA',
      type: 'bank',
      balance: 2000000,
      accentColor: '#22C55E',
      cardGradient: '',
      textColor: 'dark',
      monthlyIn: 0,
      monthlyOut: 0,
      emoji: '🏦',
    },
    {
      id: 'gopay',
      name: 'GoPay',
      shortName: 'GoPay',
      type: 'ewallet',
      balance: 500000,
      accentColor: '#0EA5E9',
      cardGradient: '',
      textColor: 'light',
      monthlyIn: 0,
      monthlyOut: 0,
      emoji: '📱',
    },
  ];

  const txs: Transaction[] = [
    {
      id: '1',
      title: 'Makan',
      amount: 100000,
      type: 'expense',
      categoryId: 'food',
      categoryLabel: 'Makanan',
      categoryEmoji: '🍔',
      walletId: 'bca',
      walletName: 'BCA',
      walletColor: '#22C55E',
      dateISO: '2026-11-29T08:00:00',
      includeInReport: true,
    },
  ];

  const summary = computeMonthlySummary(wallets, txs, 1100000, 5);
  assert.equal(summary.totalBalance, 2500000);
  assert.equal(summary.monthlyExpense, 100000);
  assert.equal(summary.dailySafeSpend, 200000);
});
