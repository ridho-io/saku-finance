import assert from 'node:assert/strict';
import test from 'node:test';
import type { MonthlySummary, Transaction } from '../types/finance';
import { buildTransactionsCsv } from './reportExport';

const SAMPLE_SUMMARY: MonthlySummary = {
  totalBalance: 14850000,
  monthlyIncome: 8500000,
  monthlyExpense: 900000,
  monthlyBudget: 4500000,
  dailySafeSpend: 1800000,
  previousMonthDelta: 7600000,
  netWorth: 14850000,
};

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    title: 'Makan Siang "Warteg, Jaya"',
    amount: 25000,
    type: 'expense',
    categoryId: 'food',
    categoryLabel: 'Makanan',
    categoryEmoji: '🍜',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#0066AE',
    dateISO: '2026-11-29T12:15:00',
    includeInReport: true,
    note: 'Catatan, pakai sambal',
  },
  {
    id: 'tx-2',
    title: 'Gaji Bulanan',
    amount: 8500000,
    type: 'income',
    categoryId: 'salary',
    categoryLabel: 'Gaji',
    categoryEmoji: '💼',
    walletId: 'mandiri',
    walletName: 'Mandiri',
    walletColor: '#FFB800',
    dateISO: '2026-11-28T09:00:00',
    includeInReport: true,
  },
];

test('buildTransactionsCsv emits UTF-8 BOM, escaped cells, signed amounts, and summary rows', () => {
  const csv = buildTransactionsCsv(SAMPLE_TRANSACTIONS, SAMPLE_SUMMARY);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /Tanggal,Judul,Tipe,Kategori,Dompet,Dompet Tujuan,Nominal \(IDR\),Catatan/);
  assert.match(csv, /"Makan Siang ""Warteg, Jaya"""/);
  assert.match(csv, /Pengeluaran,Makanan,BCA,,-25000,"Catatan, pakai sambal"/);
  assert.match(csv, /Gaji Bulanan,Pemasukan,Gaji,Mandiri,,8500000,/);
  assert.match(csv, /Total Saldo,14850000/);
  assert.match(csv, /Pengeluaran Bulan Ini,900000/);
});
