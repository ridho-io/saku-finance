import assert from 'node:assert/strict';
import test from 'node:test';
import { CATEGORIES, INITIAL_WALLETS } from '../data/mockFinance';
import { generateCsvTemplate, parseTransactionsCsv } from './dataTransfer';

test('generateCsvTemplate produces parseable CSV rows', () => {
  const csvId = generateCsvTemplate('Indonesia');
  const parsed = parseTransactionsCsv(csvId, INITIAL_WALLETS, CATEGORIES, 'Indonesia');
  assert.equal(parsed.ok, true);
  assert.equal(parsed.transactions.length, 2);
  assert.equal(parsed.transactions[0].amount, 25000);
  assert.equal(parsed.transactions[1].type, 'income');
});

test('parseTransactionsCsv handles semicolon delimiter, quotes, and invalid rows cleanly', () => {
  const csv = [
    'tanggal;keterangan;nominal;jenis;kategori;dompet;catatan',
    '2026-12-05;"Makan Siang, Ayam";45000;pengeluaran;Makanan;BCA;"Lunas"',
    '2026-12-06;"Invalid Row";0;expense;food;BCA;skip',
  ].join('\n');

  const parsed = parseTransactionsCsv(csv, INITIAL_WALLETS, CATEGORIES, 'Indonesia');
  assert.equal(parsed.ok, true);
  assert.equal(parsed.transactions.length, 1);
  assert.equal(parsed.skippedRows, 1);
  assert.equal(parsed.transactions[0].title, 'Makan Siang, Ayam');
  assert.equal(parsed.transactions[0].walletId, 'bca');
  assert.equal(parsed.transactions[0].categoryId, 'food');
  assert.equal(parsed.transactions[0].note, 'Lunas');
});
