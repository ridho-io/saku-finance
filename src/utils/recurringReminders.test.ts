import test from 'node:test';
import assert from 'node:assert/strict';
import type { RecurringItem, Wallet } from '../types/finance';
import {
  buildRecurringBillReminders,
  computeDaysUntilDue,
  computeOneDayBeforeReminder,
  resolveUpcomingDueDateISO,
  toNotificationId,
} from './recurringReminders';

const SAMPLE_WALLETS: Wallet[] = [
  {
    id: 'bca',
    name: 'Bank BCA',
    shortName: 'BCA',
    type: 'bank',
    balance: 2000000,
    accentColor: '#22C55E',
    cardGradient: '',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: '🏦',
  },
];

const SAMPLE_ITEMS: RecurringItem[] = [
  {
    id: 'rec-wifi',
    title: 'Internet Rumah & Wi-Fi',
    amount: 349000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: '2026-12-01',
    categoryId: 'bills',
    walletId: 'bca',
    emoji: '📶',
    isActive: true,
  },
  {
    id: 'rec-salary',
    title: 'Gaji Bulanan',
    amount: 8500000,
    type: 'income',
    cycle: 'Bulanan',
    nextDueDateISO: '2026-12-01',
    categoryId: 'salary',
    walletId: 'bca',
    emoji: '💼',
    isActive: true,
  },
  {
    id: 'rec-paused',
    title: 'Gym Bulanan',
    amount: 450000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: '2026-12-03',
    categoryId: 'bills',
    walletId: 'bca',
    emoji: '🏋️',
    isActive: false,
  },
];

test('computeOneDayBeforeReminder subtracts exactly 1 calendar day at 09:00 local time', () => {
  const result = computeOneDayBeforeReminder('2026-12-01', 9);
  assert.equal(result.notifyDateISO, '2026-11-30');
  assert.equal(result.notifyAt.getHours(), 9);
  assert.equal(result.notifyAt.getMinutes(), 0);
});

test('toNotificationId returns deterministic positive 31-bit integer', () => {
  const a = toNotificationId('rec-wifi');
  const b = toNotificationId('rec-wifi');
  const c = toNotificationId('rec-other');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.ok(a >= 1000 && a < 2_147_483_647);
});

test('resolveUpcomingDueDateISO rolls past due dates forward by cycle', () => {
  const ref = new Date(2026, 10, 30, 8, 0, 0); // 2026-11-30
  assert.equal(resolveUpcomingDueDateISO('2026-11-25', 'Mingguan', ref), '2026-12-02');
  assert.equal(resolveUpcomingDueDateISO('2026-11-20', 'Bulanan', ref), '2026-12-20');
  assert.equal(resolveUpcomingDueDateISO('2026-12-05', 'Bulanan', ref), '2026-12-05');
});

test('buildRecurringBillReminders schedules only active expenses with H-1 metadata', () => {
  const ref = new Date(2026, 10, 30, 8, 0, 0); // 2026-11-30 08:00
  const reminders = buildRecurringBillReminders(SAMPLE_ITEMS, SAMPLE_WALLETS, ref, 9);

  assert.equal(reminders.length, 1);
  const wifi = reminders[0];
  assert.equal(wifi.itemId, 'rec-wifi');
  assert.equal(wifi.notifyDateISO, '2026-11-30');
  assert.equal(wifi.daysUntilDue, 1);
  assert.equal(wifi.isDueTomorrow, true);
  assert.match(wifi.title, /Pengingat Tagihan Besok/);
  assert.match(wifi.body, /BCA/);
  assert.equal(wifi.notifyAt.getHours(), 9);
});

test('buildRecurringBillReminders adjusts H-1 trigger if 09:00 already passed on day before due', () => {
  const ref = new Date(2026, 10, 30, 14, 0, 0); // 2026-11-30 14:00 (past 09:00)
  const reminders = buildRecurringBillReminders(SAMPLE_ITEMS, SAMPLE_WALLETS, ref, 9);
  assert.equal(computeDaysUntilDue('2026-12-01', ref), 1);
  assert.ok(reminders[0].notifyAt.getTime() > ref.getTime());
});
