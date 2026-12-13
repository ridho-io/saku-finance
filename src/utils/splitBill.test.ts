import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDebtRecordsFromSplit,
  buildSplitBillShareText,
  calculateSplitBill,
} from './splitBill';

test('calculateSplitBill splits equally with integer-safe remainder allocation', () => {
  const result = calculateSplitBill({
    mode: 'equal',
    subtotal: 100_000,
    taxMode: 'amount',
    taxValue: 0,
    shippingFee: 0,
    discount: 0,
    participants: [
      { id: 'self', name: 'Saya', isSelf: true, customAmount: 0 },
      { id: 'f1', name: 'Budi', isSelf: false, customAmount: 0 },
      { id: 'f2', name: 'Sinta', isSelf: false, customAmount: 0 },
    ],
  });

  assert.equal(result.grandTotal, 100_000);
  const sum = result.shares.reduce((acc, s) => acc + s.share, 0);
  assert.equal(sum, 100_000);
  assert.deepEqual(
    result.shares.map((s) => s.share),
    [33_334, 33_333, 33_333]
  );
  assert.equal(result.selfShare, 33_334);
  assert.equal(result.friendsTotalShare, 66_666);
});

test('calculateSplitBill allocates tax percent, shipping, and discount proportionally in custom mode', () => {
  const result = calculateSplitBill({
    mode: 'custom',
    subtotal: 0,
    taxMode: 'percent',
    taxValue: 10, // +10% on 100k = +10k
    shippingFee: 15_000,
    discount: 5_000, // net extra +20k => grandTotal = 120k
    participants: [
      { id: 'self', name: 'Saya', isSelf: true, customAmount: 50_000 },
      { id: 'f1', name: 'Raka', isSelf: false, customAmount: 30_000 },
      { id: 'f2', name: 'Dina', isSelf: false, customAmount: 20_000 },
    ],
  });

  assert.equal(result.baseSubtotal, 100_000);
  assert.equal(result.taxAmount, 10_000);
  assert.equal(result.grandTotal, 120_000);
  assert.deepEqual(
    result.shares.map((s) => s.share),
    [60_000, 36_000, 24_000]
  );
  assert.equal(result.selfShare, 60_000);
  assert.equal(result.friendsTotalShare, 60_000);
});

test('calculateSplitBill guarantees exact sum even on uneven custom proportions', () => {
  const result = calculateSplitBill({
    mode: 'custom',
    subtotal: 0,
    taxMode: 'amount',
    taxValue: 7_777,
    shippingFee: 3_000,
    discount: 0,
    participants: [
      { id: 'self', name: 'Saya', isSelf: true, customAmount: 45_000 },
      { id: 'f1', name: 'Nadia', isSelf: false, customAmount: 28_500 },
      { id: 'f2', name: 'Bagas', isSelf: false, customAmount: 19_000 },
    ],
  });

  const sum = result.shares.reduce((acc, s) => acc + s.share, 0);
  assert.equal(sum, result.grandTotal);
  assert.equal(result.grandTotal, 45_000 + 28_500 + 19_000 + 7_777 + 3_000);
});

test('buildDebtRecordsFromSplit generates piutang records when self pays and excludes zero-share friends', () => {
  const calc = calculateSplitBill({
    mode: 'custom',
    subtotal: 0,
    taxMode: 'amount',
    taxValue: 0,
    shippingFee: 0,
    discount: 0,
    participants: [
      { id: 'self', name: 'Saya', isSelf: true, customAmount: 40_000 },
      { id: 'f1', name: 'Budi', isSelf: false, customAmount: 35_000 },
      { id: 'f2', name: 'Aldi', isSelf: false, customAmount: 0 },
    ],
  });

  const debts = buildDebtRecordsFromSplit(calc, {
    title: 'Makan UENA',
    payer: 'self',
    dueDateLabel: 'Akhir minggu',
  });

  assert.equal(debts.length, 1);
  assert.deepEqual(debts[0], {
    person: 'Budi',
    kind: 'piutang',
    amount: 35_000,
    dueDateLabel: 'Akhir minggu',
    note: 'Patungan: Makan UENA',
  });
});

test('buildDebtRecordsFromSplit generates single hutang record for self share when friend pays', () => {
  const calc = calculateSplitBill({
    mode: 'equal',
    subtotal: 120_000,
    taxMode: 'amount',
    taxValue: 0,
    shippingFee: 0,
    discount: 0,
    participants: [
      { id: 'self', name: 'Saya', isSelf: true, customAmount: 0 },
      { id: 'f1', name: 'Budi', isSelf: false, customAmount: 0 },
      { id: 'f2', name: 'Sinta', isSelf: false, customAmount: 0 },
    ],
  });

  const debts = buildDebtRecordsFromSplit(calc, {
    title: 'Kopi Kenangan',
    payer: 'friend',
    payerFriendId: 'f2',
    dueDateLabel: 'Besok',
  });

  assert.equal(debts.length, 1);
  assert.deepEqual(debts[0], {
    person: 'Sinta',
    kind: 'hutang',
    amount: 40_000,
    dueDateLabel: 'Besok',
    note: 'Patungan: Kopi Kenangan',
  });
});

test('buildSplitBillShareText formats readable Indonesian summary with extras', () => {
  const calc = calculateSplitBill({
    mode: 'equal',
    subtotal: 100_000,
    taxMode: 'amount',
    taxValue: 10_000,
    shippingFee: 10_000,
    discount: 0,
    participants: [
      { id: 'self', name: 'Saya', isSelf: true, customAmount: 0 },
      { id: 'f1', name: 'Budi', isSelf: false, customAmount: 0 },
    ],
  });

  const text = buildSplitBillShareText(calc, {
    title: 'Pizza Bareng',
    payer: 'self',
  });

  assert.match(text, /Patungan: Pizza Bareng/);
  assert.match(text, /Total tagihan: Rp 120\.000/);
  assert.match(text, /Pajak\/Servis: \+Rp 10\.000/);
  assert.match(text, /Ongkir\/Biaya lain: \+Rp 10\.000/);
  assert.match(text, /Dibayar dulu oleh: Saya/);
  assert.match(text, /- Saya: Rp 60\.000/);
  assert.match(text, /- Budi: Rp 60\.000/);
});
