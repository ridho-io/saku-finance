import assert from 'node:assert/strict';
import test from 'node:test';
import { CATEGORIES } from '../data/mockFinance';
import type { Transaction, Wallet } from '../types/finance';
import {
  applyTransactionCreate,
  applyTransactionEdit,
  removeTransactionRecord,
  restoreDeletedTransaction,
  validateProfileInput,
} from './transactionOps';

const WALLETS: Wallet[] = [
  {
    id: 'mandiri',
    name: 'Mandiri Debit',
    shortName: 'Mandiri',
    type: 'bank',
    balance: 1000000,
    accentColor: '#EAB308',
    cardGradient: '',
    textColor: 'dark',
    monthlyIn: 2000000,
    monthlyOut: 500000,
    emoji: '🏛️',
  },
  {
    id: 'gopay',
    name: 'GoPay',
    shortName: 'GoPay',
    type: 'ewallet',
    balance: 300000,
    accentColor: '#00AED6',
    cardGradient: '',
    textColor: 'light',
    monthlyIn: 400000,
    monthlyOut: 100000,
    emoji: '📱',
  },
];

const INITIAL_TXS: Transaction[] = [
  {
    id: 'tx-1',
    title: 'Makan siang',
    amount: 50000,
    type: 'expense',
    categoryId: 'food',
    categoryLabel: 'Makan',
    categoryEmoji: '🍜',
    walletId: 'mandiri',
    walletName: 'Mandiri',
    walletColor: '#EAB308',
    dateISO: '2026-11-29T12:00:00',
    includeInReport: true,
  },
];

test('applyTransactionCreate respects includeInReport flag and updates wallet balances', () => {
  const res = applyTransactionCreate(
    WALLETS,
    INITIAL_TXS,
    CATEGORIES,
    {
      type: 'expense',
      amount: 75000,
      title: 'Titip beli barang',
      categoryId: 'shopping',
      walletId: 'gopay',
      includeInReport: false,
    },
    'tx-2'
  );

  assert.ok(res.created);
  assert.equal(res.created.includeInReport, false);
  assert.equal(res.transactions.length, 2);
  assert.equal(res.wallets[1].balance, 225000);
  assert.equal(res.wallets[1].monthlyOut, 175000);
});

test('applyTransactionEdit reverses old wallet impact and applies new wallet/type/amount', () => {
  // Change tx-1 from Mandiri expense 50k -> GoPay income 150k with includeInReport: false
  const res = applyTransactionEdit(WALLETS, INITIAL_TXS, CATEGORIES, 'tx-1', {
    type: 'income',
    amount: 150000,
    title: 'Cashback Promo',
    categoryId: 'bonus',
    walletId: 'gopay',
    dateISO: '2026-11-29T13:30:00',
    includeInReport: false,
  });

  assert.ok(res.updated);
  assert.equal(res.updated.id, 'tx-1');
  assert.equal(res.updated.type, 'income');
  assert.equal(res.updated.includeInReport, false);
  assert.equal(res.wallets[0].balance, 1050000); // Mandiri refunded 50k
  assert.equal(res.wallets[0].monthlyOut, 450000);
  assert.equal(res.wallets[1].balance, 450000); // GoPay +150k
  assert.equal(res.wallets[1].monthlyIn, 550000);
});

test('removeTransactionRecord + restoreDeletedTransaction performs an exact round-trip', () => {
  const removed = removeTransactionRecord(WALLETS, INITIAL_TXS, 'tx-1');
  assert.ok(removed.removed);
  assert.equal(removed.transactions.length, 0);
  assert.equal(removed.wallets[0].balance, 1050000);
  assert.equal(removed.wallets[0].monthlyOut, 450000);

  const restored = restoreDeletedTransaction(
    removed.wallets,
    removed.transactions,
    removed.removed,
    removed.removedIndex
  );
  assert.equal(restored.transactions.length, 1);
  assert.equal(restored.transactions[0].id, 'tx-1');
  assert.equal(restored.wallets[0].balance, 1000000);
  assert.equal(restored.wallets[0].monthlyOut, 500000);
});

test('validateProfileInput rejects empty names or invalid emails', () => {
  assert.deepEqual(validateProfileInput('', 'a@b.com'), {
    ok: false,
    error: 'Nama lengkap tidak boleh kosong.',
  });
  assert.deepEqual(validateProfileInput('Budi', 'not-an-email'), {
    ok: false,
    error: 'Masukkan alamat email yang valid.',
  });
  assert.deepEqual(validateProfileInput('Budi Santoso', 'budi@saku.app'), { ok: true });
});
