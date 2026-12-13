import type { Category, Transaction, TransactionType, Wallet } from '../types/finance';
import { getLocalNowDateTimeISO, getLocalNowTimeHM } from './datePicker';

const LAST_BACKUP_KEY = 'saku_last_backup_at_v1';

export function getLastBackupTimestamp(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const val = window.localStorage.getItem(LAST_BACKUP_KEY);
    return val && val.trim().length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function markLastBackupNow(): string {
  const iso = new Date().toISOString();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LAST_BACKUP_KEY, iso);
    }
  } catch {
    // ignore
  }
  return iso;
}

export function generateCsvTemplate(language: 'Indonesia' | 'English' = 'Indonesia'): string {
  const today = getLocalNowDateTimeISO().slice(0, 10);
  if (language === 'English') {
    return [
      'dateISO,title,amount,type,categoryId,walletName,note',
      `${today}T09:00:00,"Morning Coffee",25000,expense,coffee,"Cash","Imported sample"`,
      `${today}T12:00:00,"Monthly Salary",5000000,income,salary,"BCA","Sample income"`,
    ].join('\n');
  }
  return [
    'dateISO,title,amount,type,categoryId,walletName,note',
    `${today}T09:00:00,"Kopi Pagi",25000,expense,coffee,"Dompet Tunai","Contoh impor CSV"`,
    `${today}T12:00:00,"Gaji Bulanan",5000000,income,salary,"Dompet Tunai","Contoh pemasukan"`,
  ].join('\n');
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function normalizeCsvType(raw: string): TransactionType {
  const val = raw.trim().toLowerCase();
  if (val === 'income' || val === 'pemasukan' || val === 'masuk' || val === 'credit') {
    return 'income';
  }
  if (val === 'transfer' || val === 'pindah') {
    return 'transfer';
  }
  return 'expense';
}

function normalizeCsvDateISO(raw: string): string {
  const clean = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(clean)) {
    return clean.length === 16 ? `${clean}:00` : clean.slice(0, 19);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return `${clean}T${getLocalNowTimeHM()}:00`;
  }
  return getLocalNowDateTimeISO();
}

export interface CsvParseResult {
  ok: boolean;
  transactions: Transaction[];
  skippedRows: number;
  message: string;
}

export function parseTransactionsCsv(
  rawCsv: string,
  wallets: Wallet[],
  categories: Category[],
  language: 'Indonesia' | 'English' = 'Indonesia'
): CsvParseResult {
  const isEn = language === 'English';
  const lines = rawCsv
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length < 2) {
    return {
      ok: false,
      transactions: [],
      skippedRows: 0,
      message: isEn
        ? 'CSV must include header row and at least 1 transaction row.'
        : 'CSV harus berisi baris header dan minimal 1 baris transaksi.',
    };
  }

  const headerLine = lines[0];
  const delimiter =
    (headerLine.match(/;/g)?.length ?? 0) > (headerLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const headers = splitCsvLine(headerLine, delimiter).map((h) => h.toLowerCase().trim());

  const findCol = (aliases: string[]) => headers.findIndex((h) => aliases.includes(h));
  const idxDate = findCol(['dateiso', 'date', 'tanggal', 'tgl']);
  const idxTitle = findCol(['title', 'judul', 'keterangan', 'description', 'desc']);
  const idxAmount = findCol(['amount', 'nominal', 'jumlah', 'nilai']);
  const idxType = findCol(['type', 'jenis', 'tipe']);
  const idxCategory = findCol(['categoryid', 'category', 'kategori']);
  const idxWallet = findCol(['walletname', 'walletid', 'wallet', 'dompet']);
  const idxNote = findCol(['note', 'catatan']);

  if (idxAmount === -1 || (idxTitle === -1 && idxCategory === -1)) {
    return {
      ok: false,
      transactions: [],
      skippedRows: 0,
      message: isEn
        ? 'CSV header needs at least title and amount columns (download template for reference).'
        : 'Header CSV minimal punya kolom title & amount (unduh template CSV untuk contoh).',
    };
  }

  const fallbackWallet = wallets[0] ?? {
    id: 'dompet-utama',
    name: 'Dompet Tunai',
    shortName: 'Tunai',
    accentColor: '#D2FC2B',
  };

  const imported: Transaction[] = [];
  let skippedRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const row = splitCsvLine(lines[i], delimiter);
    const amountRaw = (row[idxAmount] ?? '').replace(/[^\d.-]/g, '');
    const amount = Math.round(Math.abs(Number(amountRaw)));
    if (!Number.isFinite(amount) || amount <= 0) {
      skippedRows++;
      continue;
    }

    const type = idxType >= 0 ? normalizeCsvType(row[idxType] ?? '') : 'expense';
    const rawCat = (idxCategory >= 0 ? row[idxCategory] : '')?.trim() ?? '';
    const matchedCat =
      categories.find(
        (c) =>
          c.id.toLowerCase() === rawCat.toLowerCase() ||
          c.label.toLowerCase() === rawCat.toLowerCase()
      ) ??
      categories.find((c) => c.type === (type === 'income' ? 'income' : 'expense')) ??
      categories[0];

    const rawWallet = (idxWallet >= 0 ? row[idxWallet] : '')?.trim().toLowerCase() ?? '';
    const matchedWallet =
      wallets.find(
        (w) =>
          w.id.toLowerCase() === rawWallet ||
          w.name.toLowerCase() === rawWallet ||
          w.shortName.toLowerCase() === rawWallet
      ) ?? fallbackWallet;

    const title =
      (idxTitle >= 0 ? row[idxTitle]?.trim() : '') ||
      matchedCat?.label ||
      (type === 'income' ? 'Pemasukan CSV' : 'Transaksi CSV');
    const dateISO = normalizeCsvDateISO(idxDate >= 0 ? (row[idxDate] ?? '') : '');
    const note = idxNote >= 0 ? row[idxNote]?.trim() || undefined : undefined;

    imported.push({
      id: `tx-csv-${Date.now()}-${i}`,
      title: title.slice(0, 120),
      amount,
      type,
      categoryId: type === 'transfer' ? 'transfer' : (matchedCat?.id ?? 'food'),
      categoryLabel: type === 'transfer' ? 'Transfer' : (matchedCat?.label ?? 'Makanan'),
      categoryEmoji: type === 'transfer' ? 'transfer' : (matchedCat?.emoji ?? 'food'),
      walletId: matchedWallet.id,
      walletName: matchedWallet.shortName || matchedWallet.name,
      walletColor: matchedWallet.accentColor,
      dateISO,
      note,
      includeInReport: type !== 'transfer',
    });
  }

  if (imported.length === 0) {
    return {
      ok: false,
      transactions: [],
      skippedRows,
      message: isEn
        ? 'No valid transactions found in CSV file.'
        : 'Tidak ada transaksi valid yang bisa diimpor dari file CSV.',
    };
  }

  return {
    ok: true,
    transactions: imported,
    skippedRows,
    message: isEn
      ? `Imported ${imported.length} transactions from CSV.`
      : `Berhasil mengimpor ${imported.length} transaksi dari CSV.`,
  };
}
