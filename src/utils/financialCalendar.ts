import type { RecurringItem, Transaction, Wallet } from '../types/finance';
import { clampBillingDay, resolveBillingDayInMonth } from './creditCard';
import { getDaysInMonth } from './datePicker';
import { formatLocalYMD } from './recurringReminders';

export interface CreditCardCalendarEvent {
  id: string;
  walletId: string;
  walletName: string;
  eventKind: 'statement' | 'due';
  dayOfMonth: number;
  dateKey: string;
  usedAmount: number;
  creditLimit: number;
  accentColor: string;
}

export interface CalendarDaySummary {
  dateKey: string;
  incomeTotal: number;
  expenseTotal: number;
  transferTotal: number;
  transactionCount: number;
  dueBillsCount: number;
  dueBillsTotal: number;
  creditEventsCount: number;
  hasActivity: boolean;
}

export interface MonthCalendarSummary {
  monthKey: string;
  days: Record<string, CalendarDaySummary>;
  monthIncome: number;
  monthExpense: number;
  monthScheduledBills: number;
  activeDaysCount: number;
}

export interface CalendarDayAgenda {
  dateKey: string;
  transactions: Transaction[];
  bills: RecurringItem[];
  creditEvents: CreditCardCalendarEvent[];
  dayIncome: number;
  dayExpense: number;
  dayBillsTotal: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getRecurringDatesInMonth(
  item: RecurringItem,
  year: number,
  monthIndex0: number
): string[] {
  if (!item.isActive) return [];
  const monthKey = `${year}-${pad2(monthIndex0 + 1)}`;
  const daysInMonth = getDaysInMonth(year, monthIndex0);
  const dates = new Set<string>();

  if (item.nextDueDateISO.startsWith(monthKey)) {
    dates.add(item.nextDueDateISO);
  } else if (item.cycle === 'Bulanan' || item.cycle === 'Akhir Bulan') {
    const nextMonthKey = item.nextDueDateISO.slice(0, 7);
    if (monthKey > nextMonthKey) {
      const preferredDay =
        item.cycle === 'Akhir Bulan'
          ? daysInMonth
          : Math.min(Number(item.nextDueDateISO.slice(8, 10)) || 1, daysInMonth);
      dates.add(`${monthKey}-${pad2(preferredDay)}`);
    }
  } else if (item.cycle === 'Tahunan') {
    const [, mStr, dStr] = item.nextDueDateISO.split('-');
    if (Number(mStr) === monthIndex0 + 1 && monthKey >= item.nextDueDateISO.slice(0, 7)) {
      const day = Math.min(Number(dStr) || 1, daysInMonth);
      dates.add(`${monthKey}-${pad2(day)}`);
    }
  }

  return Array.from(dates);
}

function getCreditCardEventsInMonth(
  wallets: Wallet[],
  year: number,
  monthIndex0: number
): CreditCardCalendarEvent[] {
  const events: CreditCardCalendarEvent[] = [];
  for (const w of wallets) {
    if (w.type !== 'credit') continue;
    const usedAmount = Math.max(0, Math.round(w.balance));
    const creditLimit = Math.max(0, Math.round(w.creditLimit ?? 0));
    const statementDay = clampBillingDay(w.statementDay, 20);
    const dueDay = clampBillingDay(w.dueDay, 5);

    const statementDateKey = formatLocalYMD(
      resolveBillingDayInMonth(year, monthIndex0, statementDay)
    );
    events.push({
      id: `cc-statement-${w.id}-${statementDateKey}`,
      walletId: w.id,
      walletName: w.shortName,
      eventKind: 'statement',
      dayOfMonth: statementDay,
      dateKey: statementDateKey,
      usedAmount,
      creditLimit,
      accentColor: w.accentColor,
    });

    const dueDateKey = formatLocalYMD(
      resolveBillingDayInMonth(year, monthIndex0, dueDay)
    );
    events.push({
      id: `cc-due-${w.id}-${dueDateKey}`,
      walletId: w.id,
      walletName: w.shortName,
      eventKind: 'due',
      dayOfMonth: dueDay,
      dateKey: dueDateKey,
      usedAmount,
      creditLimit,
      accentColor: w.accentColor,
    });
  }
  return events;
}

export function buildMonthCalendarSummary(
  year: number,
  monthIndex0: number,
  transactions: Transaction[],
  recurringItems: RecurringItem[],
  wallets: Wallet[] = []
): MonthCalendarSummary {
  const monthKey = `${year}-${pad2(monthIndex0 + 1)}`;
  const days: Record<string, CalendarDaySummary> = {};

  const ensureDay = (dateKey: string): CalendarDaySummary => {
    if (!days[dateKey]) {
      days[dateKey] = {
        dateKey,
        incomeTotal: 0,
        expenseTotal: 0,
        transferTotal: 0,
        transactionCount: 0,
        dueBillsCount: 0,
        dueBillsTotal: 0,
        creditEventsCount: 0,
        hasActivity: false,
      };
    }
    return days[dateKey];
  };

  let monthIncome = 0;
  let monthExpense = 0;

  for (const tx of transactions) {
    const dateKey = tx.dateISO.slice(0, 10);
    if (!dateKey.startsWith(monthKey)) continue;
    const entry = ensureDay(dateKey);
    entry.transactionCount += 1;
    entry.hasActivity = true;

    if (tx.type === 'income') {
      entry.incomeTotal += tx.amount;
      if (tx.includeInReport) monthIncome += tx.amount;
    } else if (tx.type === 'expense') {
      entry.expenseTotal += tx.amount;
      if (tx.includeInReport) monthExpense += tx.amount;
    } else {
      entry.transferTotal += tx.amount;
    }
  }

  let monthScheduledBills = 0;
  for (const item of recurringItems) {
    const dueDates = getRecurringDatesInMonth(item, year, monthIndex0);
    for (const dateKey of dueDates) {
      const entry = ensureDay(dateKey);
      entry.dueBillsCount += 1;
      if (item.type === 'expense') {
        entry.dueBillsTotal += item.amount;
        monthScheduledBills += item.amount;
      }
      entry.hasActivity = true;
    }
  }

  for (const ccEvent of getCreditCardEventsInMonth(wallets, year, monthIndex0)) {
    const entry = ensureDay(ccEvent.dateKey);
    entry.creditEventsCount += 1;
    entry.hasActivity = true;
  }

  return {
    monthKey,
    days,
    monthIncome,
    monthExpense,
    monthScheduledBills,
    activeDaysCount: Object.keys(days).length,
  };
}

export function getCalendarDayAgenda(
  dateKey: string,
  transactions: Transaction[],
  recurringItems: RecurringItem[],
  wallets: Wallet[] = []
): CalendarDayAgenda {
  const dayTransactions = transactions
    .filter((tx) => tx.dateISO.slice(0, 10) === dateKey)
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  const [yStr, mStr] = dateKey.split('-');
  const year = Number(yStr);
  const monthIndex0 = (Number(mStr) || 1) - 1;

  const bills = recurringItems.filter((item) => {
    if (!item.isActive || !Number.isFinite(year)) return false;
    return getRecurringDatesInMonth(item, year, monthIndex0).includes(dateKey);
  });

  const creditEvents = Number.isFinite(year)
    ? getCreditCardEventsInMonth(wallets, year, monthIndex0).filter(
        (ev) => ev.dateKey === dateKey
      )
    : [];

  let dayIncome = 0;
  let dayExpense = 0;
  for (const tx of dayTransactions) {
    if (tx.type === 'income') dayIncome += tx.amount;
    if (tx.type === 'expense') dayExpense += tx.amount;
  }

  const dayBillsTotal = bills
    .filter((b) => b.type === 'expense')
    .reduce((sum, b) => sum + b.amount, 0);

  return {
    dateKey,
    transactions: dayTransactions,
    bills,
    creditEvents,
    dayIncome,
    dayExpense,
    dayBillsTotal,
  };
}
