import type { MonthlySummary, Transaction } from '../types/finance';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const TX_TYPE_LABELS: Record<Transaction['type'], string> = {
  expense: 'Pengeluaran',
  income: 'Pemasukan',
  transfer: 'Transfer',
};

export function buildTransactionsCsv(
  transactions: Transaction[],
  summary: MonthlySummary
): string {
  const header = ['Tanggal', 'Judul', 'Tipe', 'Kategori', 'Dompet', 'Dompet Tujuan', 'Nominal (IDR)', 'Catatan'];

  const rows = transactions.map((tx) => {
    const signedAmount =
      tx.type === 'expense' ? -Math.abs(tx.amount) : Math.abs(tx.amount);
    return [
      tx.dateISO,
      tx.title,
      TX_TYPE_LABELS[tx.type] ?? tx.type,
      tx.categoryLabel,
      tx.walletName,
      tx.toWalletName ?? '',
      signedAmount,
      tx.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const summaryRows = [
    '',
    ['Ringkasan Bulanan', 'Nominal (IDR)'].map(escapeCsvCell).join(','),
    ['Total Saldo', summary.totalBalance].map(escapeCsvCell).join(','),
    ['Pemasukan Bulan Ini', summary.monthlyIncome].map(escapeCsvCell).join(','),
    ['Pengeluaran Bulan Ini', summary.monthlyExpense].map(escapeCsvCell).join(','),
    ['Anggaran Bulanan', summary.monthlyBudget].map(escapeCsvCell).join(','),
  ];

  // UTF-8 BOM for clean display in Excel / mobile spreadsheet viewers
  return `\uFEFF${[header.map(escapeCsvCell).join(','), ...rows, ...summaryRows].join('\n')}`;
}
