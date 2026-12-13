import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCleanStarterSeed,
  INITIAL_ASSETS,
  INITIAL_CLEAN_SHORTCUTS,
  INITIAL_DEBTS,
  INITIAL_GOALS,
  INITIAL_PROFILE,
  INITIAL_RECURRING,
  INITIAL_SETTINGS,
  INITIAL_SHORTCUTS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
} from '../data/mockFinance.ts';
import {
  compactPinnedBadges,
  expandPinnedBadges,
  isValidFirestoreId,
  sanitizeAssetDoc,
  sanitizeDebtDoc,
  sanitizeFirestoreId,
  sanitizeGoalDoc,
  sanitizePrivateProfileDoc,
  sanitizeRecurringDoc,
  sanitizeShortcutDoc,
  sanitizeTransactionDoc,
  sanitizeUserAccountDoc,
  sanitizeWalletDoc,
} from './firestoreValidation.ts';

test('isValidFirestoreId and sanitizeFirestoreId guard against path traversal and empty strings', () => {
  assert.equal(isValidFirestoreId('user_123-abc'), true);
  assert.equal(isValidFirestoreId('../admin'), false);
  assert.equal(isValidFirestoreId(''), false);

  const sanitized = sanitizeFirestoreId('../bad/id?x=1', 'tx');
  assert.equal(isValidFirestoreId(sanitized), true);
  assert.equal(sanitized.includes('/'), false);
});

test('sanitizeUserAccountDoc enforces displayName, streakDays >= 1, YMD format, and <= 3 non-empty pinnedBadges', () => {
  const out = sanitizeUserAccountDoc({
    ownerId: 'uid_abc123',
    profile: {
      ...INITIAL_PROFILE,
      name: 'A'.repeat(150),
      avatarInitial: 'ABCDE',
      longestStreak: -5,
      pinnedBadges: ['badge-1', null, 'badge-7'],
    },
    streakDays: 0,
    lastStreakDateYMD: 'invalid-date',
    monthlyBudget: -200,
  });

  assert.equal(out.ownerId, 'uid_abc123');
  assert.equal(out.displayName.length, 80);
  assert.equal(out.avatarInitial.length, 4);
  assert.equal(out.longestStreak, 0);
  assert.equal(out.streakDays, 1);
  assert.equal(out.lastStreakDateYMD, '');
  assert.equal(out.monthlyBudget, 0);
  assert.deepEqual(out.pinnedBadges, ['badge-1', 'badge-7']);

  assert.deepEqual(compactPinnedBadges(['b1', 'b2', 'b3', 'b4']), ['b1', 'b2', 'b3']);
  assert.deepEqual(expandPinnedBadges(['b1', 'b2']), ['b1', 'b2', null]);
});

test('sanitizePrivateProfileDoc isolates email and caps settings/categoryBudgets map keys', () => {
  const out = sanitizePrivateProfileDoc({
    ownerId: 'uid_abc123',
    email: 'user@example.com',
    settings: INITIAL_SETTINGS,
    categoryBudgets: { food: 1800000, transport: -50 },
  });

  assert.equal(out.email, 'user@example.com');
  assert.equal(Object.keys(out.settings).length <= 24, true);
  assert.equal(out.categoryBudgets.food, 1800000);
  assert.equal(out.categoryBudgets.transport, 0);
});

test('sanitizeWalletDoc drops oversized customImage (> 350KB) and strips undefined fields', () => {
  const baseWallet = INITIAL_WALLETS[0];
  const out = sanitizeWalletDoc('uid_1', {
    ...baseWallet,
    cardCustom: {
      ...baseWallet.cardCustom,
      customImage: 'data:image/jpeg;base64,' + 'A'.repeat(360000),
    },
  });

  assert.equal(out.cardCustom?.customImage, undefined);
  assert.equal(out.cardCustom?.networkBadge, 'GPN');
  assert.equal(out.creditLimit, undefined);
  assert.equal(out.statementDay, undefined);
  assert.equal(out.dueDay, undefined);
  assert.equal(Object.values(out).includes(undefined), false);

  const ccOut = sanitizeWalletDoc('uid_1', {
    ...baseWallet,
    id: 'cc-bca',
    type: 'credit',
    balance: -500,
    creditLimit: 15000000,
    statementDay: 99,
    dueDay: 0,
  });
  assert.equal(ccOut.type, 'credit');
  assert.equal(ccOut.balance, -500);
  assert.equal(ccOut.creditLimit, 15000000);
  assert.equal(ccOut.statementDay, 31);
  assert.equal(ccOut.dueDay, 1);
});

test('sanitizeTransactionDoc ensures amount >= 1, omits transfer fields on expenses, and clamps note', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const out = sanitizeTransactionDoc('uid_1', {
    ...tx,
    amount: 0,
    toWalletId: 'should-clear',
    toWalletName: 'Should Clear',
    note: 'N'.repeat(500),
  });

  assert.equal(out.amount, 1);
  assert.equal(out.toWalletId, '');
  assert.equal(out.toWalletName, '');
  assert.equal(out.note.length, 300);
});

test('sanitizeRecurringDoc, Goal, Debt, Asset, Shortcut obey all field bounds', () => {
  const rec = sanitizeRecurringDoc('uid_1', {
    ...INITIAL_RECURRING[0],
    historyDates: Array.from({ length: 40 }, (_, i) => `2026-01-${String((i % 28) + 1).padStart(2, '0')}`),
  });
  assert.equal(rec.historyDates.length, 24);

  const goal = sanitizeGoalDoc('uid_1', { ...INITIAL_GOALS[0], targetAmount: 0, currentAmount: -10 });
  assert.equal(goal.targetAmount, 1);
  assert.equal(goal.currentAmount, 0);

  const debt = sanitizeDebtDoc('uid_1', { ...INITIAL_DEBTS[0], amount: -100 });
  assert.equal(debt.amount, 1);

  const asset = sanitizeAssetDoc('uid_1', { ...INITIAL_ASSETS[0], purchaseValue: -5, currentValue: -2 });
  assert.equal(asset.purchaseValue, 0);
  assert.equal(asset.currentValue, 0);

  const shortcut = sanitizeShortcutDoc('uid_1', INITIAL_SHORTCUTS[2]);
  assert.ok(shortcut.preset);
  assert.equal(Object.keys(shortcut.preset).length <= 10, true);
});

test('buildCleanStarterSeed initializes clean account defaults compatible with Firestore rules', () => {
  const seed = buildCleanStarterSeed({ name: 'Nadia Putri', email: 'nadia@example.com' });
  assert.equal(seed.monthlyBudget, 0);
  assert.equal(seed.streakState.streakDays, 1);
  assert.equal(seed.streakState.lastStreakDateYMD, null);
  assert.equal(seed.wallets.length, 1);
  assert.equal(seed.wallets[0].id, 'dompet-utama');
  assert.equal(seed.wallets[0].balance, 0);
  assert.equal(seed.transactions.length, 0);

  const sanitizedUser = sanitizeUserAccountDoc({
    ownerId: 'uid_clean',
    profile: seed.profile,
    streakDays: seed.streakState.streakDays,
    lastStreakDateYMD: seed.streakState.lastStreakDateYMD,
    monthlyBudget: seed.monthlyBudget,
  });
  assert.equal(sanitizedUser.displayName, 'Nadia Putri');
  assert.equal(sanitizedUser.streakDays, 1);
  assert.equal(sanitizedUser.lastStreakDateYMD, '');
  assert.equal(sanitizedUser.monthlyBudget, 0);

  const sanitizedWallet = sanitizeWalletDoc('uid_clean', seed.wallets[0]);
  assert.equal(sanitizedWallet.id, 'dompet-utama');
  assert.equal(sanitizedWallet.cardNumberLast4, '');

  for (const sc of INITIAL_CLEAN_SHORTCUTS) {
    const cleanSc = sanitizeShortcutDoc('uid_clean', sc);
    assert.equal(cleanSc.preset?.walletId, undefined);
  }
});
