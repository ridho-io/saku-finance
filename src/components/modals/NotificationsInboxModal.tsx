import { ArrowRight, Bell, CheckCheck, Settings, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { AppThemeMode } from '../../types/finance';
import { triggerHaptic } from '../../utils/haptics';
import type { AppNotificationItem, AppNotificationTarget } from '../../utils/notificationsInbox';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';

interface NotificationsInboxModalProps {
  isOpen: boolean;
  notifications: AppNotificationItem[];
  theme?: AppThemeMode;
  onClose: () => void;
  onMarkAllRead: () => void;
  onDismissItem: (id: string) => void;
  onNavigateTarget: (target: AppNotificationTarget, id: string) => void;
  onOpenSettings: () => void;
}

export function NotificationsInboxModal({
  isOpen,
  notifications,
  theme = 'dark',
  onClose,
  onMarkAllRead,
  onDismissItem,
  onNavigateTarget,
  onOpenSettings,
}: NotificationsInboxModalProps) {
  const surface = getThemeSurfaceTokens(theme);
  const unreadCount = notifications.filter((n) => n.isUnread).length;

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Kotak Masuk Notifikasi"
          data-testid="notifications-inbox-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="fixed inset-0 bg-black/75"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 380 }}
            className={`relative z-10 flex max-h-full sm:max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
              surface.isDarkSheet
                ? 'bg-[#171A12] text-white border border-white/10'
                : 'bg-white text-neutral-900'
            }`}
          >
            <div className="flex shrink-0 justify-center pt-3 sm:hidden">
              <div
                className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
                aria-hidden="true"
              />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-5 pt-3 pb-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className={`font-display text-lg font-extrabold tracking-tight ${surface.primaryText}`}>
                  Notifikasi
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-saku-lime px-2 py-0.5 text-[11px] font-extrabold text-[var(--saku-accent-fg)] tabular-nums">
                    {unreadCount} baru
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    data-testid="notif-mark-all-read"
                    onClick={onMarkAllRead}
                    aria-label="Tandai semua dibaca"
                    title="Tandai semua dibaca"
                    className={`flex h-9.5 w-9.5 items-center justify-center rounded-full ${surface.iconCircle}`}
                  >
                    <CheckCheck className={`h-4 w-4 ${surface.accentTextOnSurface}`} />
                  </button>
                )}

                <button
                  type="button"
                  data-testid="notif-open-settings"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  aria-label="Pengaturan notifikasi"
                  title="Pengaturan notifikasi"
                  className={`flex h-9.5 w-9.5 items-center justify-center rounded-full ${surface.iconCircle}`}
                >
                  <Settings className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleDismiss}
                  aria-label="Tutup kotak masuk notifikasi"
                  className={`flex h-9.5 w-9.5 items-center justify-center rounded-full ${surface.iconCircle}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Notification list */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-safe space-y-2.5">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                      surface.isDarkSheet ? 'bg-white/10 text-saku-lime' : 'bg-[#F4F5F2] text-neutral-700'
                    }`}
                  >
                    <Bell className="h-6 w-6" />
                  </div>
                  <p className={`mt-4 text-sm font-extrabold ${surface.primaryText}`}>
                    Semua notifikasi sudah beres
                  </p>
                  <p className={`mt-1 max-w-xs text-xs leading-relaxed ${surface.secondaryText}`}>
                    Pengingat tagihan rutin, batas anggaran, dan hutang jatuh tempo akan tampil di
                    sini.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    data-testid={`notif-item-${item.id}`}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      item.isUnread
                        ? surface.isDarkSheet
                          ? 'border-saku-lime/35 bg-saku-lime/8'
                          : 'border-[#0E1109]/15 bg-[#F8FEE7]'
                        : surface.isDarkSheet
                          ? 'border-white/[0.08] bg-white/[0.04]'
                          : 'border-neutral-200 bg-[#F7F8F5]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            surface.isDarkSheet
                              ? 'bg-white/10 text-saku-lime'
                              : 'bg-white text-neutral-800 shadow-2xs'
                          }`}
                        >
                          <AppIcon icon={item.emoji} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                item.isUrgent
                                  ? 'bg-[#EF4444]/15 text-[#EF4444]'
                                  : surface.isDarkSheet
                                    ? 'bg-white/10 text-saku-lime'
                                    : 'bg-neutral-200 text-neutral-800'
                              }`}
                            >
                              {item.badge}
                            </span>
                            {item.isUnread && (
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-saku-lime"
                              />
                            )}
                          </div>
                          <p className={`mt-1 text-xs font-extrabold leading-snug ${surface.primaryText}`}>
                            {item.title}
                          </p>
                          <p className={`mt-0.5 text-xs leading-relaxed ${surface.secondaryText}`}>
                            {item.body}
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              onNavigateTarget(item.target, item.id);
                              onClose();
                            }}
                            className={`mt-2 inline-flex items-center gap-1 text-xs font-extrabold ${
                              surface.isDarkSheet
                                ? 'text-saku-lime hover:underline'
                                : 'text-[#0E1109] hover:underline'
                            }`}
                          >
                            <span>Lihat</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDismissItem(item.id)}
                        aria-label={`Hapus notifikasi ${item.title}`}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                          surface.isDarkSheet
                            ? 'text-white/45 hover:bg-white/10 hover:text-white'
                            : 'text-neutral-400 hover:bg-neutral-200 hover:text-neutral-800'
                        }`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}
