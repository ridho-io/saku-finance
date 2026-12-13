import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_WALLETS } from '../data/mockFinance.ts';
import {
  normalizeNavigationAction,
  normalizeParsedTransactionDraft,
  parseLocalTransactionFallback,
} from './aiDraftParser.ts';

test('normalizeParsedTransactionDraft maps natural language food expense to valid wallet and category', () => {
  const draft = normalizeParsedTransactionDraft(
    {
      type: 'expense',
      amount: 23000,
      title: 'Makan siang di warteg',
      categoryId: 'food',
      walletId: 'bca',
      dateISO: '2026-11-29T12:15',
    },
    INITIAL_WALLETS
  );

  assert.ok(draft);
  assert.equal(draft.type, 'expense');
  assert.equal(draft.amount, 23000);
  assert.equal(draft.categoryId, 'food');
  assert.equal(draft.walletId, 'bca');
  assert.equal(draft.dateISO, '2026-11-29T12:15:00');
});

test('normalizeParsedTransactionDraft rejects zero or invalid amounts and falls back cleanly for transfers', () => {
  const invalid = normalizeParsedTransactionDraft({ amount: 0, title: 'Kosong' }, INITIAL_WALLETS);
  assert.equal(invalid, null);

  const transfer = normalizeParsedTransactionDraft(
    {
      type: 'transfer',
      amount: 250000,
      walletId: 'Mandiri',
      toWalletId: 'GoPay',
    },
    INITIAL_WALLETS
  );

  assert.ok(transfer);
  assert.equal(transfer.type, 'transfer');
  assert.equal(transfer.walletId, 'mandiri');
  assert.equal(transfer.toWalletId, 'gopay');
  assert.equal(transfer.title, 'Transfer ke GoPay');
});

test('normalizeNavigationAction resolves supported Saku app destinations', () => {
  assert.deepEqual(normalizeNavigationAction('emoney'), {
    label: 'Cek Saldo e-Money NFC',
    tab: 'home',
    openEmoney: true,
  });
  assert.deepEqual(normalizeNavigationAction('budgeting'), {
    label: 'Buka Budgeting',
    tab: 'more',
    moreSection: 'budgeting',
  });
  assert.equal(normalizeNavigationAction('unknown_screen'), null);
});

test('parseLocalTransactionFallback parses Indonesian text, slang, transfers, and yesterday offline', () => {
  const coffee = parseLocalTransactionFallback({
    text: 'kopi 25rb gopay',
    wallets: INITIAL_WALLETS,
    todayISO: '2026-12-08T10:30:00',
  });
  assert.ok(coffee);
  assert.equal(coffee.type, 'expense');
  assert.equal(coffee.amount, 25000);
  assert.equal(coffee.categoryId, 'coffee');
  assert.equal(coffee.walletId, 'gopay');

  const yesterdayMeal = parseLocalTransactionFallback({
    text: 'kemarin makan siang 38k di warteg pakai seabank',
    wallets: INITIAL_WALLETS,
    todayISO: '2026-12-08T10:30:00',
  });
  assert.ok(yesterdayMeal);
  assert.equal(yesterdayMeal.amount, 38000);
  assert.equal(yesterdayMeal.categoryId, 'food');
  assert.equal(yesterdayMeal.walletId, 'seabank');
  assert.equal(yesterdayMeal.dateISO, '2026-12-07T10:30:00');

  const salary = parseLocalTransactionFallback({
    text: 'gaji masuk 8.5jt ke mandiri',
    wallets: INITIAL_WALLETS,
    todayISO: '2026-12-08T10:30:00',
  });
  assert.ok(salary);
  assert.equal(salary.type, 'income');
  assert.equal(salary.amount, 8500000);
  assert.equal(salary.categoryId, 'salary');
  assert.equal(salary.walletId, 'mandiri');

  const transfer = parseLocalTransactionFallback({
    text: 'transfer 300rb dari bca ke gopay',
    wallets: INITIAL_WALLETS,
    todayISO: '2026-12-08T10:30:00',
  });
  assert.ok(transfer);
  assert.equal(transfer.type, 'transfer');
  assert.equal(transfer.amount, 300000);
  assert.equal(transfer.walletId, 'bca');
  assert.equal(transfer.toWalletId, 'gopay');

  const slang = parseLocalTransactionFallback({
    text: 'parkir goceng',
    wallets: INITIAL_WALLETS,
    todayISO: '2026-12-08T10:30:00',
  });
  assert.ok(slang);
  assert.equal(slang.amount, 5000);
  assert.equal(slang.categoryId, 'transport');
});
