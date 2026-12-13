import assert from 'node:assert/strict';
import test from 'node:test';
import type { Wallet } from '../types/finance';
import {
  NOTIFICATION_SOURCE_APPS,
  parseBankNotificationText,
} from './notificationCapture';

const MOCK_WALLETS: Wallet[] = [
  {
    id: 'bca-main',
    name: 'BCA Debit',
    shortName: 'BCA',
    type: 'bank',
    balance: 4_500_000,
    accentColor: '#1B68E8',
    cardGradient: '',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: 'bank',
    cardDesign: 'bca',
  },
  {
    id: 'gopay-main',
    name: 'GoPay',
    shortName: 'GoPay',
    type: 'ewallet',
    balance: 350_000,
    accentColor: '#00AED6',
    cardGradient: '',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: 'wallet',
    cardDesign: 'gopay',
  },
  {
    id: 'mandiri-main',
    name: 'Mandiri Livin',
    shortName: 'Mandiri',
    type: 'bank',
    balance: 2_000_000,
    accentColor: '#004B91',
    cardGradient: '',
    textColor: 'light',
    monthlyIn: 0,
    monthlyOut: 0,
    emoji: 'bank',
    cardDesign: 'mandiri',
  },
];

test('parses myBCA notification with merchant and maps to BCA wallet', () => {
  const res = parseBankNotificationText({
    text: 'myBCA: Transaksi berhasil Rp45.000 · KOPI KENANGAN dengan BCA Debit',
    wallets: MOCK_WALLETS,
    nowISO: '2026-12-11T10:15:00',
  });
  assert.equal(res.status, 'parsed');
  if (res.status === 'parsed') {
    assert.equal(res.app.id, 'mybca');
    assert.equal(res.draft.type, 'expense');
    assert.equal(res.draft.amount, 45000);
    assert.equal(res.draft.title, 'Kopi Kenangan');
    assert.equal(res.draft.walletId, 'bca-main');
    assert.equal(res.draft.categoryId, 'coffee');
  }
});

test('parses GoPay QRIS notification and detects GoFood category', () => {
  const res = parseBankNotificationText({
    text: 'GoPay: Pembayaran berhasil sebesar Rp58.500 di GOFOOD WARUNG NASI',
    wallets: MOCK_WALLETS,
  });
  assert.equal(res.status, 'parsed');
  if (res.status === 'parsed') {
    assert.equal(res.app.id, 'gopay');
    assert.equal(res.draft.amount, 58500);
    assert.equal(res.draft.walletId, 'gopay-main');
    assert.equal(res.draft.categoryId, 'food');
  }
});

test('parses Livin incoming transfer as income transaction', () => {
  const res = parseBankNotificationText({
    text: "Livin' by Mandiri: Dana masuk Rp1.250.000 dari PT KARYA DIGITAL",
    wallets: MOCK_WALLETS,
  });
  assert.equal(res.status, 'parsed');
  if (res.status === 'parsed') {
    assert.equal(res.app.id, 'livin');
    assert.equal(res.draft.type, 'income');
    assert.equal(res.draft.amount, 1250000);
    assert.equal(res.draft.walletId, 'mandiri-main');
  }
});

test('strictly rejects OTP, failed payments, and promo blasts', () => {
  const otp = parseBankNotificationText({
    text: 'myBCA: Kode OTP Anda 482910. Jangan berikan kepada siapa pun.',
    wallets: MOCK_WALLETS,
  });
  assert.equal(otp.status, 'ignored_otp');

  const failed = parseBankNotificationText({
    text: 'Pembayaran QRIS Rp120.000 di Indomaret gagal karena saldo tidak cukup.',
    wallets: MOCK_WALLETS,
  });
  assert.equal(failed.status, 'ignored_failed');

  const promo = parseBankNotificationText({
    text: 'Promo akhir pekan! Diskon voucher GoFood s.d Rp50.000 pakai GoPay.',
    wallets: MOCK_WALLETS,
  });
  assert.equal(promo.status, 'ignored_promo');
});

test('respects allowedAppIds allowlist and ignores unselected apps', () => {
  const res = parseBankNotificationText({
    text: 'DANA: Pembayaran berhasil Rp30.000 di Alfamart',
    allowedAppIds: ['mybca', 'gopay'],
    wallets: MOCK_WALLETS,
  });
  assert.equal(res.status, 'ignored_unselected');
  assert.ok(NOTIFICATION_SOURCE_APPS.length >= 10);
});
