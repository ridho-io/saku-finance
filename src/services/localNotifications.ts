import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { RecurringItem, Wallet } from '../types/finance';
import { buildCreditCardReminders } from '../utils/creditCard';
import {
  buildRecurringBillReminders,
  type ScheduledBillReminder,
} from '../utils/recurringReminders';

export type NotificationPermissionMode = 'granted' | 'prompt' | 'denied' | 'unsupported';

export interface NotificationSyncResult {
  runtime: 'capacitor-native' | 'web-preview';
  permission: NotificationPermissionMode;
  scheduled: ScheduledBillReminder[];
  message: string;
}

const SAKU_CHANNEL_ID = 'saku-bill-reminders';
const STORAGE_PENDING_KEY = 'saku_scheduled_bill_reminders_v1';

export function isNativeNotificationRuntime(): boolean {
  return Capacitor.isNativePlatform();
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionMode> {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.checkPermissions();
      if (status.display === 'granted') return 'granted';
      if (status.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'prompt';
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    const perm = window.Notification.permission;
    if (perm === 'granted') return 'granted';
    if (perm === 'denied') return 'denied';
    return 'prompt';
  }

  return 'unsupported';
}

export async function requestNotificationPermission(): Promise<NotificationPermissionMode> {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.requestPermissions();
      if (status.display === 'granted') return 'granted';
      if (status.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'denied';
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const perm = await window.Notification.requestPermission();
      if (perm === 'granted') return 'granted';
      if (perm === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'denied';
    }
  }

  return 'unsupported';
}

async function ensureAndroidChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
  try {
    await LocalNotifications.createChannel({
      id: SAKU_CHANNEL_ID,
      name: 'Pengingat Tagihan Saku',
      description: 'Notifikasi 1 hari sebelum langganan atau tagihan jatuh tempo',
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Channel creation may throw on older Android or webviews; safe to ignore
  }
}

export async function syncRecurringBillNotifications(
  items: RecurringItem[],
  wallets: Wallet[],
  enabled: boolean
): Promise<NotificationSyncResult> {
  const now = new Date();
  const scheduled = enabled
    ? [
        ...buildRecurringBillReminders(items, wallets, now),
        ...buildCreditCardReminders(wallets, now),
      ].sort((a, b) => a.daysUntilDue - b.daysUntilDue)
    : [];

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        STORAGE_PENDING_KEY,
        JSON.stringify(
          scheduled.map((r) => ({
            id: r.id,
            itemId: r.itemId,
            title: r.title,
            body: r.body,
            notifyDateISO: r.notifyDateISO,
            dueDateISO: r.dueDateISO,
          }))
        )
      );
    }
  } catch {
    // Ignore storage errors
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }

      if (!enabled || scheduled.length === 0) {
        return {
          runtime: 'capacitor-native',
          permission: await getNotificationPermissionStatus(),
          scheduled: [],
          message: enabled
            ? 'Belum ada tagihan aktif untuk dijadwalkan.'
            : 'Pengingat tagihan H-1 dinonaktifkan.',
        };
      }

      let permission = await getNotificationPermissionStatus();
      if (permission === 'prompt') {
        permission = await requestNotificationPermission();
      }

      if (permission !== 'granted') {
        return {
          runtime: 'capacitor-native',
          permission,
          scheduled,
          message: 'Izin notifikasi perangkat belum diberikan.',
        };
      }

      await ensureAndroidChannel();

      await LocalNotifications.schedule({
        notifications: scheduled.map((item) => ({
          id: item.id,
          title: item.title,
          body: item.body,
          channelId: SAKU_CHANNEL_ID,
          schedule: {
            at: item.notifyAt,
            allowWhileIdle: true,
          },
          extra: {
            itemId: item.itemId,
            dueDateISO: item.dueDateISO,
          },
        })),
      });

      return {
        runtime: 'capacitor-native',
        permission: 'granted',
        scheduled,
        message: `${scheduled.length} pengingat H-1 terjadwal lewat Capacitor Local Notifications.`,
      };
    } catch {
      return {
        runtime: 'capacitor-native',
        permission: await getNotificationPermissionStatus(),
        scheduled,
        message: `${scheduled.length} pengingat H-1 disiapkan untuk perangkat.`,
      };
    }
  }

  const webPerm = await getNotificationPermissionStatus();
  return {
    runtime: 'web-preview',
    permission: webPerm,
    scheduled,
    message: enabled
      ? `${scheduled.length} pengingat H-1 aktif · Siap sinkron ke Android Notification saat dibungkus Capacitor.`
      : 'Pengingat tagihan H-1 sedang nonaktif.',
  };
}

export async function triggerTestBillNotification(
  reminder?: ScheduledBillReminder
): Promise<{ ok: boolean; title: string; body: string }> {
  const title = reminder?.title ?? 'Pengingat Tagihan Besok: Spotify & Google One';
  const body =
    reminder?.body ?? 'Rp 89.000 jatuh tempo besok via blu. Ketuk untuk catat tepat waktu.';

  if (Capacitor.isNativePlatform()) {
    try {
      let permission = await getNotificationPermissionStatus();
      if (permission === 'prompt') {
        permission = await requestNotificationPermission();
      }
      if (permission === 'granted') {
        await ensureAndroidChannel();
        await LocalNotifications.schedule({
          notifications: [
            {
              id: 999001,
              title,
              body,
              channelId: SAKU_CHANNEL_ID,
              schedule: { at: new Date(Date.now() + 1200), allowWhileIdle: true },
            },
          ],
        });
        return { ok: true, title, body };
      }
    } catch {
      // Fallback to in-app display below
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      let perm = window.Notification.permission;
      if (perm === 'default') {
        perm = await window.Notification.requestPermission();
      }
      if (perm === 'granted') {
        new window.Notification(title, { body });
      }
    } catch {
      // Browser may block Notification constructor in some webviews/iframes
    }
  }

  return { ok: true, title, body };
}
