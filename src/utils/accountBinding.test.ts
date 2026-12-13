import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCleanStarterSeed } from '../data/mockFinance';
import {
  buildDemoFinanceDataset,
  hasMeaningfulFinanceData,
  mergeFinancePayloads,
  resolveCloudLoginOutcome,
  resolveGuestToCloudBindPlan,
} from './accountBinding';

test('hasMeaningfulFinanceData detects untouched clean starter seed as false', () => {
  const clean = buildCleanStarterSeed();
  assert.equal(hasMeaningfulFinanceData(clean), false);
});

test('hasMeaningfulFinanceData detects user transactions, modified starter wallet, or bills as true', () => {
  const withBalance = buildCleanStarterSeed();
  withBalance.wallets[0] = { ...withBalance.wallets[0], balance: 300000 };
  assert.equal(hasMeaningfulFinanceData(withBalance), true);

  const withWalletName = buildCleanStarterSeed();
  withWalletName.wallets[0] = { ...withWalletName.wallets[0], name: 'BCA Debit' };
  assert.equal(hasMeaningfulFinanceData(withWalletName), true);

  const withRecurring = buildCleanStarterSeed();
  withRecurring.recurringItems.push({
    id: 'rec-1',
    title: 'Listrik',
    amount: 200000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: '2026-12-20',
    categoryId: 'bills',
    walletId: 'dompet-utama',
    emoji: 'zap',
    isActive: true,
  });
  assert.equal(hasMeaningfulFinanceData(withRecurring), true);

  const withCustomCard = buildCleanStarterSeed();
  withCustomCard.wallets[0] = { ...withCustomCard.wallets[0], cardDesign: 'bca' };
  assert.equal(hasMeaningfulFinanceData(withCustomCard), true);
});

test('resolveCloudLoginOutcome distinguishes brand-new user, returning user with data, and returning empty user', () => {
  assert.equal(resolveCloudLoginOutcome({ exists: false, hasCloudData: false }), 'force-setup');
  assert.equal(resolveCloudLoginOutcome({ exists: true, hasCloudData: true }), 'go-home');
  assert.equal(resolveCloudLoginOutcome({ exists: true, hasCloudData: false }), 'ask-setup');
});

test('resolveGuestToCloudBindPlan prompts merge/replace for any existing registered account (empty or populated) when guest has data', () => {
  assert.equal(resolveGuestToCloudBindPlan(false, false, true), 'seed-fresh');
  assert.equal(resolveGuestToCloudBindPlan(false, false, false), 'seed-fresh');
  assert.equal(resolveGuestToCloudBindPlan(false, true, true), 'use-cloud');
  // Brand-new Google account (not registered before) + guest data -> upload immediately
  assert.equal(resolveGuestToCloudBindPlan(true, false, false), 'upload-guest');
  // Already registered Google account with NO data + guest data -> prompt merge/replace
  assert.equal(resolveGuestToCloudBindPlan(true, false, true), 'prompt-conflict');
  // Already registered Google account WITH data + guest data -> prompt merge/replace
  assert.equal(resolveGuestToCloudBindPlan(true, true, true), 'prompt-conflict');
});

test('mergeFinancePayloads preserves both cloud and guest records without ID collision', () => {
  const cloud = buildCleanStarterSeed({ name: 'Cloud User', email: 'cloud@example.com' });
  cloud.wallets = [
    {
      ...cloud.wallets[0],
      id: 'dompet-utama',
      name: 'BCA Cloud',
      shortName: 'BCA',
      balance: 1000000,
    },
  ];
  cloud.transactions = [
    {
      id: 'tx-1',
      title: 'Gaji',
      amount: 5000000,
      type: 'income',
      categoryId: 'salary',
      categoryLabel: 'Gaji',
      categoryEmoji: '💼',
      walletId: 'dompet-utama',
      walletName: 'BCA',
      walletColor: '#2563EB',
      dateISO: '2026-12-01T09:00:00',
      includeInReport: true,
    },
  ];

  const guest = buildCleanStarterSeed();
  guest.wallets = [
    {
      ...guest.wallets[0],
      id: 'dompet-utama',
      name: 'GoPay Lokal',
      shortName: 'GoPay',
      balance: 250000,
    },
  ];
  guest.transactions = [
    {
      id: 'tx-1',
      title: 'Kopi Lokal',
      amount: 28000,
      type: 'expense',
      categoryId: 'coffee',
      categoryLabel: 'Kopi',
      categoryEmoji: '☕',
      walletId: 'dompet-utama',
      walletName: 'GoPay',
      walletColor: '#00AED6',
      dateISO: '2026-12-09T14:00:00',
      includeInReport: true,
    },
  ];

  const merged = mergeFinancePayloads(cloud, guest);
  assert.equal(merged.wallets.length, 2);
  assert.equal(merged.wallets[0].id, 'dompet-utama');
  assert.equal(merged.wallets[1].id, 'dompet-utama-lokal');

  assert.equal(merged.transactions.length, 2);
  // Newest transaction sorted first
  assert.equal(merged.transactions[0].title, 'Kopi Lokal');
  assert.equal(merged.transactions[0].walletId, 'dompet-utama-lokal');
  assert.notEqual(merged.transactions[0].id, merged.transactions[1].id);
});

test('mergeFinancePayloads drops untouched cloud starter placeholder when merging guest into an empty registered account', () => {
  const emptyCloud = buildCleanStarterSeed({ name: 'Cloud User', email: 'cloud@example.com' });
  const guest = buildCleanStarterSeed();
  guest.wallets = [
    {
      ...guest.wallets[0],
      id: 'dompet-utama',
      name: 'BCA Lokal',
      shortName: 'BCA',
      balance: 750000,
    },
  ];

  const merged = mergeFinancePayloads(emptyCloud, guest);
  assert.equal(merged.wallets.length, 1);
  assert.equal(merged.wallets[0].id, 'dompet-utama');
  assert.equal(merged.wallets[0].name, 'BCA Lokal');
  assert.equal(merged.wallets[0].balance, 750000);
});

test('buildDemoFinanceDataset preserves display preferences and populates rich demo entries', () => {
  const demo = buildDemoFinanceDataset({ theme: 'light', currency: 'USD', language: 'English' });
  assert.equal(demo.settings.theme, 'light');
  assert.equal(demo.settings.currency, 'USD');
  assert.equal(demo.settings.language, 'English');
  assert.ok(demo.wallets.length >= 4);
  assert.ok(demo.transactions.length >= 6);
  assert.ok(demo.recurringItems.length >= 3);
  assert.ok(demo.savingsGoals.length >= 2);
});
