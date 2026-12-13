import type {
  AppSettings,
  DebtRecord,
  MoreSection,
  NavTab,
  RecurringItem,
  Wallet,
} from '../types/finance';
import { computeCreditCardMetrics } from './creditCard';
import type { CategoryBudgetProgress } from './financeModules';
import { formatIDR } from './formatters';
import { computeDaysUntilDue, formatShortIndoDate, resolveUpcomingDueDateISO } from './recurringReminders';

export interface AppNotificationTarget {
  tab: NavTab;
  moreSection?: MoreSection;
}

export interface AppNotificationItem {
  id: string;
  kind: 'recurring' | 'budget' | 'debt' | 'summary' | 'credit';
  emoji: string;
  title: string;
  body: string;
  badge: string;
  isUrgent: boolean;
  isUnread: boolean;
  target: AppNotificationTarget;
}

export interface BuildNotificationsInput {
  recurringItems: RecurringItem[];
  categoryBudgetProgress: CategoryBudgetProgress[];
  debts: DebtRecord[];
  wallets?: Wallet[];
  settings: AppSettings;
  streakDays: number;
  monthlyExpense: number;
  monthlyBudget: number;
  dismissedIds: string[];
  readIds: string[];
  referenceDate?: Date;
}

export function buildAppNotifications({
  recurringItems,
  categoryBudgetProgress,
  debts,
  wallets = [],
  settings,
  streakDays,
  monthlyExpense,
  monthlyBudget,
  dismissedIds,
  readIds,
  referenceDate = new Date(2026, 10, 29),
}: BuildNotificationsInput): AppNotificationItem[] {
  const dismissedSet = new Set(dismissedIds);
  const readSet = new Set(readIds);
  const items: AppNotificationItem[] = [];

  if (settings.remindersEnabled) {
    for (const rec of recurringItems) {
      if (!rec.isActive || rec.type !== 'expense') continue;
      const dueISO = resolveUpcomingDueDateISO(rec.nextDueDateISO, rec.cycle, referenceDate);
      const daysUntil = computeDaysUntilDue(dueISO, referenceDate);
      if (daysUntil > 3) continue;

      const id = `notif-rec-${rec.id}-${dueISO}`;
      if (dismissedSet.has(id)) continue;

      const badge =
        daysUntil <= 0
          ? 'Hari ini'
          : daysUntil === 1
            ? 'Besok'
            : `${daysUntil} hari lagi`;

      items.push({
        id,
        kind: 'recurring',
        emoji: rec.emoji || 'repeat',
        title:
          daysUntil <= 0
            ? `Jatuh tempo hari ini: ${rec.title}`
            : `Tagihan rutin ${badge.toLowerCase()}: ${rec.title}`,
        body: `${formatIDR(rec.amount)} jatuh tempo ${formatShortIndoDate(dueISO)}. Ketuk untuk catat atau cek detail.`,
        badge,
        isUrgent: daysUntil <= 1,
        isUnread: !readSet.has(id),
        target: { tab: 'more', moreSection: 'subscriptions' },
      });
    }

    for (const w of wallets) {
      if (w.type !== 'credit') continue;
      const metrics = computeCreditCardMetrics(w, [], referenceDate);
      if (metrics.usedAmount > 0 && metrics.daysUntilDue <= 5) {
        const id = `notif-cc-due-${w.id}-${metrics.nextDueISO}`;
        if (!dismissedSet.has(id)) {
          const badge =
            metrics.daysUntilDue <= 0
              ? 'Hari ini'
              : metrics.daysUntilDue === 1
                ? 'Besok'
                : `${metrics.daysUntilDue} hari lagi`;
          items.push({
            id,
            kind: 'credit',
            emoji: 'card',
            title:
              metrics.daysUntilDue <= 0
                ? `Jatuh tempo kartu kredit hari ini: ${w.shortName}`
                : `Tagihan kartu kredit ${badge.toLowerCase()}: ${w.shortName}`,
            body: `Tagihan ${formatIDR(metrics.usedAmount)} jatuh tempo ${formatShortIndoDate(
              metrics.nextDueISO
            )}. Ketuk untuk bayar tagihan.`,
            badge,
            isUrgent: metrics.daysUntilDue <= 1,
            isUnread: !readSet.has(id),
            target: { tab: 'wallets' },
          });
        }
      }
    }
  }

  for (const w of wallets) {
    if (w.type !== 'credit') continue;
    const metrics = computeCreditCardMetrics(w, [], referenceDate);
    if (
      metrics.creditLimit > 0 &&
      (metrics.utilizationStatus === 'over' || metrics.utilizationStatus === 'warning')
    ) {
      const id = `notif-cc-limit-${w.id}-${metrics.utilizationStatus}`;
      if (!dismissedSet.has(id)) {
        const isOver = metrics.utilizationStatus === 'over';
        items.push({
          id,
          kind: 'credit',
          emoji: 'card',
          title: isOver
            ? `Limit kartu ${w.shortName} terlewati (${metrics.utilizationPct}%)`
            : `Limit kartu ${w.shortName} hampir penuh (${metrics.utilizationPct}%)`,
          body: `Tagihan ${formatIDR(metrics.usedAmount)} dari limit ${formatIDR(
            metrics.creditLimit
          )}.`,
          badge: isOver ? 'Over Limit' : `Limit ${metrics.utilizationPct}%`,
          isUrgent: isOver,
          isUnread: !readSet.has(id),
          target: { tab: 'wallets' },
        });
      }
    }
  }

  if (settings.budgetWarning) {
    for (const cat of categoryBudgetProgress) {
      if (cat.status !== 'warning' && cat.status !== 'over') continue;
      const id = `notif-budget-${cat.categoryId}-${cat.status}`;
      if (dismissedSet.has(id)) continue;

      items.push({
        id,
        kind: 'budget',
        emoji: cat.emoji,
        title:
          cat.status === 'over'
            ? `Anggaran ${cat.label} terlewati (${cat.percent}%)`
            : `Anggaran ${cat.label} hampir penuh (${cat.percent}%)`,
        body: `Terpakai ${formatIDR(cat.spent)} dari batas ${formatIDR(cat.limit)}.`,
        badge: cat.status === 'over' ? 'Melebihi' : 'Waspada',
        isUrgent: cat.status === 'over',
        isUnread: !readSet.has(id),
        target: { tab: 'more', moreSection: 'budgeting' },
      });
    }
  }

  if (settings.notifDebts !== false) {
    const activeDebts = debts.filter((d) => !d.isSettled);
    for (const debt of activeDebts.slice(0, 3)) {
      const id = `notif-debt-${debt.id}`;
      if (dismissedSet.has(id)) continue;

      const isPiutang = debt.kind === 'piutang';
      items.push({
        id,
        kind: 'debt',
        emoji: 'handshake',
        title: isPiutang
          ? `Piutang dari ${debt.person}`
          : `Hutang ke ${debt.person}`,
        body: `${formatIDR(debt.amount)} · Jatuh tempo ${debt.dueDateLabel}.`,
        badge: isPiutang ? 'Piutang' : 'Hutang',
        isUrgent: false,
        isUnread: !readSet.has(id),
        target: { tab: 'more', moreSection: 'debts' },
      });
    }
  }

  if (settings.notifWeeklySummary !== false) {
    const summaryId = 'notif-weekly-summary';
    if (!dismissedSet.has(summaryId)) {
      const pct = monthlyBudget > 0 ? Math.round((monthlyExpense / monthlyBudget) * 100) : 0;
      items.push({
        id: summaryId,
        kind: 'summary',
        emoji: 'chart',
        title: `Ringkasan mingguan · Streak ${streakDays} hari`,
        body: `Pengeluaran bulan ini ${formatIDR(monthlyExpense)} (${pct}% dari batas anggaran).`,
        badge: 'Mingguan',
        isUrgent: false,
        isUnread: !readSet.has(summaryId),
        target: { tab: 'analytics' },
      });
    }
  }

  return items;
}
