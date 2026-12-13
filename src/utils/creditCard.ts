import type { Transaction, Wallet } from '../types/finance';
import { formatIDR } from './formatters';
import {
  computeDaysUntilDue,
  computeOneDayBeforeReminder,
  formatLocalYMD,
  formatShortIndoDate,
  toNotificationId,
  type ScheduledBillReminder,
} from './recurringReminders';

export type CreditUtilizationStatus = 'safe' | 'warning' | 'over';

export interface CreditCardMetrics {
  creditLimit: number;
  usedAmount: number;
  availableLimit: number;
  overLimitAmount: number;
  utilizationPct: number;
  utilizationStatus: CreditUtilizationStatus;
  statementDay: number;
  dueDay: number;
  cycleStartISO: string;
  nextStatementISO: string;
  daysUntilStatement: number;
  nextDueISO: string;
  daysUntilDue: number;
  currentCycleSpend: number;
}

export interface CreditPortfolioTotals {
  creditCardCount: number;
  totalLimit: number;
  totalDebt: number;
  totalAvailableLimit: number;
}

export function isCreditCardWallet(wallet?: Pick<Wallet, 'type'> | null): boolean {
  return wallet?.type === 'credit';
}

export function clampBillingDay(day: unknown, fallback = 20): number {
  const num = typeof day === 'number' ? Math.round(day) : Number.NaN;
  if (!Number.isFinite(num) || num < 1) return Math.min(31, Math.max(1, Math.round(fallback)));
  return Math.min(31, Math.max(1, num));
}

export function resolveBillingDayInMonth(
  year: number,
  monthIndex0: number,
  day: number
): Date {
  const lastDayOfMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const safeDay = Math.min(clampBillingDay(day), lastDayOfMonth);
  return new Date(year, monthIndex0, safeDay, 0, 0, 0, 0);
}

function getRefMidnight(referenceDate: Date): Date {
  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );
}

export function resolveNextBillingDateISO(
  day: number,
  referenceDate: Date = new Date()
): string {
  const safeDay = clampBillingDay(day);
  const ref = getRefMidnight(referenceDate);
  let candidate = resolveBillingDayInMonth(ref.getFullYear(), ref.getMonth(), safeDay);
  if (candidate.getTime() < ref.getTime()) {
    candidate = resolveBillingDayInMonth(ref.getFullYear(), ref.getMonth() + 1, safeDay);
  }
  return formatLocalYMD(candidate);
}

export function resolveNextDueDateISO(
  dueDay: number,
  referenceDate: Date = new Date()
): string {
  return resolveNextBillingDateISO(dueDay, referenceDate);
}

export function computeCurrentStatementCycle(
  statementDay: number,
  referenceDate: Date = new Date()
): {
  cycleStartISO: string;
  nextStatementISO: string;
  daysUntilStatement: number;
} {
  const safeDay = clampBillingDay(statementDay, 20);
  const ref = getRefMidnight(referenceDate);
  const thisMonthCutoff = resolveBillingDayInMonth(ref.getFullYear(), ref.getMonth(), safeDay);

  let cycleStartDate: Date;
  let nextStatementDate: Date;

  if (ref.getTime() <= thisMonthCutoff.getTime()) {
    const prevCutoff = resolveBillingDayInMonth(ref.getFullYear(), ref.getMonth() - 1, safeDay);
    cycleStartDate = new Date(
      prevCutoff.getFullYear(),
      prevCutoff.getMonth(),
      prevCutoff.getDate() + 1,
      0,
      0,
      0,
      0
    );
    nextStatementDate = thisMonthCutoff;
  } else {
    cycleStartDate = new Date(
      thisMonthCutoff.getFullYear(),
      thisMonthCutoff.getMonth(),
      thisMonthCutoff.getDate() + 1,
      0,
      0,
      0,
      0
    );
    nextStatementDate = resolveBillingDayInMonth(ref.getFullYear(), ref.getMonth() + 1, safeDay);
  }

  const nextStatementISO = formatLocalYMD(nextStatementDate);
  return {
    cycleStartISO: formatLocalYMD(cycleStartDate),
    nextStatementISO,
    daysUntilStatement: computeDaysUntilDue(nextStatementISO, referenceDate),
  };
}

export function computeCreditCardMetrics(
  wallet: Wallet,
  transactions: Transaction[] = [],
  referenceDate: Date = new Date()
): CreditCardMetrics {
  const creditLimit = Math.max(0, Math.round(wallet.creditLimit ?? 0));
  const usedAmount = Math.max(0, Math.round(wallet.balance));
  const availableLimit = Math.max(0, creditLimit - usedAmount);
  const overLimitAmount = creditLimit > 0 ? Math.max(0, usedAmount - creditLimit) : 0;
  const utilizationPct =
    creditLimit > 0
      ? Math.round((usedAmount / creditLimit) * 100)
      : usedAmount > 0
        ? 100
        : 0;
  const utilizationStatus: CreditUtilizationStatus =
    overLimitAmount > 0 || utilizationPct > 100
      ? 'over'
      : utilizationPct >= 80
        ? 'warning'
        : 'safe';

  const statementDay = clampBillingDay(wallet.statementDay, 20);
  const dueDay = clampBillingDay(wallet.dueDay, 5);
  const cycle = computeCurrentStatementCycle(statementDay, referenceDate);
  const nextDueISO = resolveNextDueDateISO(dueDay, referenceDate);
  const daysUntilDue = computeDaysUntilDue(nextDueISO, referenceDate);

  let currentCycleSpend = 0;
  for (const tx of transactions) {
    const isCardCharge =
      (tx.type === 'expense' && tx.walletId === wallet.id) ||
      (tx.type === 'transfer' && tx.walletId === wallet.id);
    if (!isCardCharge) continue;
    const dateKey = tx.dateISO.slice(0, 10);
    if (dateKey >= cycle.cycleStartISO && dateKey <= cycle.nextStatementISO) {
      currentCycleSpend += tx.amount;
    }
  }

  return {
    creditLimit,
    usedAmount,
    availableLimit,
    overLimitAmount,
    utilizationPct,
    utilizationStatus,
    statementDay,
    dueDay,
    cycleStartISO: cycle.cycleStartISO,
    nextStatementISO: cycle.nextStatementISO,
    daysUntilStatement: cycle.daysUntilStatement,
    nextDueISO,
    daysUntilDue,
    currentCycleSpend,
  };
}

export function computeCreditPortfolioTotals(wallets: Wallet[]): CreditPortfolioTotals {
  let creditCardCount = 0;
  let totalLimit = 0;
  let totalDebt = 0;
  let totalAvailableLimit = 0;

  for (const w of wallets) {
    if (w.type !== 'credit') continue;
    creditCardCount += 1;
    const limit = Math.max(0, Math.round(w.creditLimit ?? 0));
    const debt = Math.max(0, Math.round(w.balance));
    totalLimit += limit;
    totalDebt += debt;
    totalAvailableLimit += Math.max(0, limit - debt);
  }

  return {
    creditCardCount,
    totalLimit,
    totalDebt,
    totalAvailableLimit,
  };
}

export function pickDefaultPaymentSourceWallet(
  wallets: Wallet[],
  creditWalletId: string
): Wallet | null {
  const candidates = wallets.filter(
    (w) => w.type !== 'credit' && w.id !== creditWalletId
  );
  if (candidates.length === 0) return null;

  const rankType = (type: Wallet['type']) => {
    if (type === 'bank') return 3;
    if (type === 'ewallet') return 2;
    if (type === 'card') return 1;
    return 0;
  };

  const sorted = [...candidates].sort((a, b) => {
    const aHasFunds = a.balance > 0 ? 1 : 0;
    const bHasFunds = b.balance > 0 ? 1 : 0;
    if (aHasFunds !== bHasFunds) return bHasFunds - aHasFunds;
    const typeDiff = rankType(b.type) - rankType(a.type);
    if (typeDiff !== 0) return typeDiff;
    return b.balance - a.balance;
  });

  return sorted[0] ?? null;
}

export function buildCreditCardReminders(
  wallets: Wallet[],
  referenceDate: Date = new Date(),
  reminderHour = 9
): ScheduledBillReminder[] {
  return wallets
    .filter((w) => w.type === 'credit' && Math.round(w.balance) > 0)
    .map((wallet) => {
      const dueDay = clampBillingDay(wallet.dueDay, 5);
      const effectiveDueISO = resolveNextDueDateISO(dueDay, referenceDate);
      const daysUntilDue = computeDaysUntilDue(effectiveDueISO, referenceDate);
      const { notifyAt, notifyDateISO } = computeOneDayBeforeReminder(
        effectiveDueISO,
        reminderHour
      );

      let scheduleDate = notifyAt;
      if (daysUntilDue <= 1 && notifyAt.getTime() <= referenceDate.getTime()) {
        scheduleDate = new Date(referenceDate.getTime() + 10_000);
      }

      const usedAmount = Math.max(0, Math.round(wallet.balance));
      const dueLabel = formatShortIndoDate(effectiveDueISO);
      const title =
        daysUntilDue === 0
          ? `Jatuh Tempo CC Hari Ini: ${wallet.shortName}`
          : `Pengingat Kartu Kredit Besok: ${wallet.shortName}`;
      const body =
        daysUntilDue === 0
          ? `Tagihan ${formatIDR(usedAmount)} jatuh tempo hari ini (${dueLabel}). Ketuk untuk bayar tepat waktu.`
          : `Tagihan ${formatIDR(usedAmount)} jatuh tempo besok (${dueLabel}). Ketuk untuk siapkan pembayaran.`;

      return {
        id: toNotificationId(`cc:${wallet.id}`),
        itemId: `cc:${wallet.id}`,
        title,
        body,
        itemTitle: `Tagihan ${wallet.shortName}`,
        amount: usedAmount,
        walletName: wallet.shortName,
        dueDateISO: effectiveDueISO,
        notifyDateISO,
        notifyAt: scheduleDate,
        daysUntilDue,
        isDueTomorrow: daysUntilDue === 1,
        isDueToday: daysUntilDue === 0,
      };
    })
    .sort((a, b) => a.daysUntilDue - b.daysUntilDue);
}
