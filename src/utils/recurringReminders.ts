import type { RecurringItem, Wallet } from '../types/finance';
import { formatIDR } from './formatters';

export interface ScheduledBillReminder {
  id: number;
  itemId: string;
  title: string;
  body: string;
  itemTitle: string;
  amount: number;
  walletName: string;
  dueDateISO: string;
  notifyDateISO: string;
  notifyAt: Date;
  daysUntilDue: number;
  isDueTomorrow: boolean;
  isDueToday: boolean;
}

const SHORT_MONTHS_ID = [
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
];

export function parseLocalDateParts(dateISO: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateISO.trim());
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }
  const parsed = new Date(dateISO);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      year: parsed.getFullYear(),
      month: parsed.getMonth() + 1,
      day: parsed.getDate(),
    };
  }
  return { year: 2026, month: 12, day: 1 };
}

export function formatLocalYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortIndoDate(dateISO: string): string {
  const { year, month, day } = parseLocalDateParts(dateISO);
  const label = SHORT_MONTHS_ID[Math.max(0, Math.min(11, month - 1))] ?? 'Jan';
  return `${String(day).padStart(2, '0')} ${label} ${year}`;
}

/**
 * Generates a deterministic positive 31-bit integer ID required by Android LocalNotifications.
 */
export function toNotificationId(itemId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < itemId.length; i += 1) {
    hash ^= itemId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (Math.abs(hash) % 2_000_000_000) + 1000;
}

/**
 * Advances a recurring due date by its cycle until its due date is >= reference day.
 */
export function resolveUpcomingDueDateISO(
  dueDateISO: string,
  cycle: RecurringItem['cycle'],
  referenceDate: Date = new Date()
): string {
  const { year, month, day } = parseLocalDateParts(dueDateISO);
  const due = new Date(year, month - 1, day, 0, 0, 0, 0);
  const refDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  );

  let guard = 0;
  while (due.getTime() < refDay.getTime() && guard < 120) {
    guard += 1;
    if (cycle === 'Mingguan') {
      due.setDate(due.getDate() + 7);
    } else if (cycle === 'Tahunan') {
      due.setFullYear(due.getFullYear() + 1);
    } else if (cycle === 'Akhir Bulan') {
      due.setMonth(due.getMonth() + 2, 0);
    } else {
      due.setMonth(due.getMonth() + 1);
    }
  }

  return formatLocalYMD(due);
}

/**
 * Computes the H-1 reminder Date (1 calendar day before due date at reminderHour:00 local time).
 */
export function computeOneDayBeforeReminder(
  dueDateISO: string,
  reminderHour = 9
): { notifyAt: Date; notifyDateISO: string } {
  const { year, month, day } = parseLocalDateParts(dueDateISO);
  const notifyAt = new Date(year, month - 1, day - 1, reminderHour, 0, 0, 0);
  return {
    notifyAt,
    notifyDateISO: formatLocalYMD(notifyAt),
  };
}

export function computeDaysUntilDue(dueDateISO: string, referenceDate: Date = new Date()): number {
  const { year, month, day } = parseLocalDateParts(dueDateISO);
  const dueMidnight = new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  ).getTime();
  return Math.round((dueMidnight - refMidnight) / (1000 * 60 * 60 * 24));
}

export function buildRecurringBillReminders(
  items: RecurringItem[],
  wallets: Wallet[],
  referenceDate: Date = new Date(),
  reminderHour = 9
): ScheduledBillReminder[] {
  const walletMap = new Map(wallets.map((w) => [w.id, w.shortName]));

  return items
    .filter((item) => item.isActive && item.type === 'expense')
    .map((item) => {
      const effectiveDueISO = resolveUpcomingDueDateISO(
        item.nextDueDateISO,
        item.cycle,
        referenceDate
      );
      const daysUntilDue = computeDaysUntilDue(effectiveDueISO, referenceDate);
      const { notifyAt, notifyDateISO } = computeOneDayBeforeReminder(
        effectiveDueISO,
        reminderHour
      );

      // If H-1 09:00 already passed today while the bill is due tomorrow or today,
      // schedule a near-immediate reminder (+10s) so Android still delivers the alert.
      let scheduleDate = notifyAt;
      if (daysUntilDue <= 1 && notifyAt.getTime() <= referenceDate.getTime()) {
        scheduleDate = new Date(referenceDate.getTime() + 10_000);
      }

      const walletName = walletMap.get(item.walletId) ?? 'Dompet utama';
      const dueLabel = formatShortIndoDate(effectiveDueISO);
      const title =
        daysUntilDue === 0
          ? `Jatuh Tempo Hari Ini: ${item.title}`
          : `Pengingat Tagihan Besok: ${item.title}`;
      const body =
        daysUntilDue === 0
          ? `${formatIDR(item.amount)} jatuh tempo hari ini (${dueLabel}) via ${walletName}.`
          : `${formatIDR(item.amount)} jatuh tempo besok (${dueLabel}) via ${walletName}.`;

      return {
        id: toNotificationId(item.id),
        itemId: item.id,
        title,
        body,
        itemTitle: item.title,
        amount: item.amount,
        walletName,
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
