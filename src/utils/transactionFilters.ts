import type { Transaction, TransactionType } from '../types/finance';
import {
  formatShortDateKey,
  getLocalCurrentMonthKey,
  getLocalTodayDateKey,
} from './datePicker';

export type TransactionDateMode = 'day' | 'week' | 'month' | 'all' | 'custom';

export interface TransactionFilterState {
  type: 'all' | TransactionType;
  walletIds: string[];
  categoryIds: string[];
  dateMode: TransactionDateMode;
  monthKey: string; // YYYY-MM, e.g. '2026-12'
  customStartDate: string; // YYYY-MM-DD
  customEndDate: string; // YYYY-MM-DD
  searchQuery: string;
}

export const INDO_MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const INDO_SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export function createDefaultTransactionFilter(
  monthKey: string = getLocalCurrentMonthKey(),
  referenceDateYMD: string = getLocalTodayDateKey()
): TransactionFilterState {
  return {
    type: 'all',
    walletIds: [],
    categoryIds: [],
    dateMode: 'month',
    monthKey,
    customStartDate: `${monthKey}-01`,
    customEndDate: referenceDateYMD,
    searchQuery: '',
  };
}

export function formatMonthKeyLabel(monthKey: string, short = false): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) {
    return monthKey;
  }
  const name = short ? INDO_SHORT_MONTH_NAMES[monthIdx] : INDO_MONTH_NAMES[monthIdx];
  return `${name} ${year}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) {
    return getLocalCurrentMonthKey();
  }
  const d = new Date(Date.UTC(year, monthIdx + deltaMonths, 1));
  const nextYear = d.getUTCFullYear();
  const nextMonth = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${nextYear}-${nextMonth}`;
}

export function getDatePeriodSummary(
  filter: Pick<TransactionFilterState, 'dateMode' | 'monthKey' | 'customStartDate' | 'customEndDate'>,
  referenceDateYMD: string = getLocalTodayDateKey()
): string {
  switch (filter.dateMode) {
    case 'month':
      return formatMonthKeyLabel(filter.monthKey);
    case 'day':
      return `Hari ini · ${formatShortDateKey(referenceDateYMD, 'Indonesia', false)}`;
    case 'week': {
      const ref = new Date(`${referenceDateYMD}T00:00:00Z`);
      const start = new Date(ref.getTime() - 6 * 24 * 60 * 60 * 1000);
      const startDay = start.getUTCDate();
      const endDay = ref.getUTCDate();
      const monthName = INDO_SHORT_MONTH_NAMES[ref.getUTCMonth()];
      return `${startDay}–${endDay} ${monthName} ${ref.getUTCFullYear()}`;
    }
    case 'all':
      return 'Semua waktu';
    case 'custom':
      if (filter.customStartDate && filter.customEndDate) {
        return `${filter.customStartDate.slice(5)} s.d. ${filter.customEndDate.slice(5)}`;
      }
      return 'Rentang kustom';
  }
}

export function countActiveAdvancedFilters(
  filter: TransactionFilterState,
  defaultMonthKey: string = getLocalCurrentMonthKey()
): number {
  let count = 0;
  if (filter.walletIds.length > 0) count += 1;
  if (filter.categoryIds.length > 0) count += 1;
  if (filter.dateMode !== 'month' || filter.monthKey !== defaultMonthKey) count += 1;
  return count;
}

export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilterState,
  referenceDateYMD: string = getLocalTodayDateKey()
): Transaction[] {
  const q = filter.searchQuery.trim().toLowerCase();
  const refMs = new Date(`${referenceDateYMD}T23:59:59Z`).getTime();
  const weekStartMs = new Date(`${referenceDateYMD}T00:00:00Z`).getTime() - 6 * 24 * 60 * 60 * 1000;

  return transactions.filter((tx) => {
    if (filter.type !== 'all' && tx.type !== filter.type) return false;

    if (filter.walletIds.length > 0) {
      const matchesWallet =
        filter.walletIds.includes(tx.walletId) ||
        (tx.toWalletId ? filter.walletIds.includes(tx.toWalletId) : false);
      if (!matchesWallet) return false;
    }

    if (filter.categoryIds.length > 0) {
      if (!filter.categoryIds.includes(tx.categoryId)) return false;
    }

    const txDateYMD = tx.dateISO.slice(0, 10);
    if (filter.dateMode === 'month') {
      if (!txDateYMD.startsWith(filter.monthKey)) return false;
    } else if (filter.dateMode === 'day') {
      if (txDateYMD !== referenceDateYMD) return false;
    } else if (filter.dateMode === 'week') {
      const txMs = new Date(`${txDateYMD}T12:00:00Z`).getTime();
      if (txMs < weekStartMs || txMs > refMs) return false;
    } else if (filter.dateMode === 'custom') {
      if (filter.customStartDate && txDateYMD < filter.customStartDate) return false;
      if (filter.customEndDate && txDateYMD > filter.customEndDate) return false;
    }

    if (q) {
      const haystack = `${tx.title} ${tx.categoryLabel} ${tx.walletName} ${tx.toWalletName ?? ''} ${tx.note ?? ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}
