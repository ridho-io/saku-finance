import type { Transaction, Wallet } from '../types/finance';
import { getLocalTodayDateKey } from './datePicker';

export interface WalletTrendPoint {
  dateKey: string;
  label: string;
  balance: number;
}

export interface Wallet30DayStats {
  delta30Days: number;
  series: WalletTrendPoint[];
  startLabel: string;
  midLabel: string;
  endLabel: string;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatShortDayMonth(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  return `${d} ${SHORT_MONTHS[(m || 1) - 1] ?? 'Nov'}`;
}

/**
 * Reconstructs a clean 30-day daily balance timeline for a wallet ending on `referenceDateKey`
 * by walking backward from the wallet's current balance through its transactions.
 */
export function buildWallet30DayStats(
  wallet: Wallet,
  transactions: Transaction[],
  referenceDateKey: string = getLocalTodayDateKey()
): Wallet30DayStats {
  const [ry, rm, rd] = referenceDateKey.split('-').map(Number);
  const pad2 = (n: number) => String(n).padStart(2, '0');

  const dayKeys: string[] = [];
  for (let offset = 29; offset >= 0; offset--) {
    const dt = new Date(ry, (rm || 1) - 1, (rd || 1) - offset);
    dayKeys.push(`${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`);
  }

  const startKey = dayKeys[0];
  const dailyNetMap = new Map<string, number>();

  const isCredit = wallet.type === 'credit';

  for (const tx of transactions) {
    const dateKey = tx.dateISO.slice(0, 10);
    let effect = 0;
    if (tx.type === 'income' && tx.walletId === wallet.id) {
      effect = isCredit ? -tx.amount : tx.amount;
    } else if (tx.type === 'expense' && tx.walletId === wallet.id) {
      effect = isCredit ? tx.amount : -tx.amount;
    } else if (tx.type === 'transfer') {
      if (tx.walletId === wallet.id) effect += isCredit ? tx.amount : -tx.amount;
      if (tx.toWalletId === wallet.id) effect += isCredit ? -tx.amount : tx.amount;
    }
    if (effect !== 0) {
      dailyNetMap.set(dateKey, (dailyNetMap.get(dateKey) ?? 0) + effect);
    }
  }

  // Walk backwards from current balance on referenceDateKey
  const reversedBalances = new Array<number>(dayKeys.length);
  let cursorBalance = wallet.balance;
  for (let i = dayKeys.length - 1; i >= 0; i--) {
    reversedBalances[i] = cursorBalance;
    const netForDay = dailyNetMap.get(dayKeys[i]) ?? 0;
    cursorBalance -= netForDay;
  }

  const series: WalletTrendPoint[] = dayKeys.map((dateKey, idx) => ({
    dateKey,
    label: idx === dayKeys.length - 1 ? 'Hari ini' : formatShortDayMonth(dateKey),
    balance: reversedBalances[idx],
  }));

  let delta30Days = 0;
  for (const [dateKey, net] of dailyNetMap.entries()) {
    if (dateKey >= startKey && dateKey <= referenceDateKey) {
      delta30Days += net;
    }
  }

  return {
    delta30Days,
    series,
    startLabel: formatShortDayMonth(dayKeys[0]),
    midLabel: formatShortDayMonth(dayKeys[Math.floor(dayKeys.length / 2)]),
    endLabel: 'Hari ini',
  };
}

/**
 * Summarizes incoming and outgoing money for a specific wallet within a list of month-filtered transactions.
 */
export function computeWalletPeriodTotals(
  walletId: string,
  periodTransactions: Transaction[]
): { incoming: number; outgoing: number } {
  let incoming = 0;
  let outgoing = 0;
  for (const tx of periodTransactions) {
    if (tx.type === 'income' && tx.walletId === walletId) {
      incoming += tx.amount;
    } else if (tx.type === 'expense' && tx.walletId === walletId) {
      outgoing += tx.amount;
    } else if (tx.type === 'transfer') {
      if (tx.toWalletId === walletId) incoming += tx.amount;
      if (tx.walletId === walletId) outgoing += tx.amount;
    }
  }
  return { incoming, outgoing };
}
