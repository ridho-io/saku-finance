import {
  AlertTriangle,
  BarChart3,
  Bell,
  Handshake,
  Repeat,
  Smartphone,
  TrendingUp,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  type NotificationPermissionMode,
} from '../../services/localNotifications';
import type { AppSettings, AppThemeMode } from '../../types/finance';
import { triggerHaptic } from '../../utils/haptics';
import {
  getNativeFeatureStatus,
  getWebUnavailableMessage,
} from '../../utils/platformCapabilities';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  theme?: AppThemeMode;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenNotificationCapture?: () => void;
  onClose: () => void;
}

export function NotificationSettingsModal({
  isOpen,
  settings,
  theme = 'dark',
  onUpdateSettings,
  onOpenNotificationCapture,
  onClose,
}: NotificationSettingsModalProps) {
  const surface = getThemeSurfaceTokens(theme);
  const [permission, setPermission] = useState<NotificationPermissionMode>('prompt');
  const [notice, setNotice] = useState<string | null>(null);

  const handleDismiss = () => {
    triggerHaptic('dismiss');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    getNotificationPermissionStatus().then((status) => {
      if (active) setPermission(status);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerHaptic('dismiss');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const handleEnablePermission = async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
    if (next === 'granted') {
      setNotice('Izin notifikasi aktif! Pengingat tagihan dan anggaran siap dikirim.');
      if (typeof window !== 'undefined' && 'Notification' in window) {
        try {
          new window.Notification('Saku Notifikasi Aktif', {
            body: 'Kamu akan menerima pengingat H-1 tagihan rutin dan peringatan anggaran.',
          });
        } catch {
          // Ignore webview restrictions
        }
      }
    } else if (next === 'denied') {
      setNotice('Izin notifikasi ditolak browser. Aktifkan lewat pengaturan izin situs.');
    } else {
      setNotice('Gunakan versi Android APK Saku untuk notifikasi lokal penuh.');
    }
  };

  const toggleRows = [
    {
      key: 'budgetWarning' as const,
      label: 'Peringatan budget',
      desc: 'Notifikasi saat kategori mendekati atau melewati batas',
      checked: settings.budgetWarning,
      Icon: AlertTriangle,
    },
    {
      key: 'notifDebts' as const,
      label: 'Utang & piutang',
      desc: 'Pengingat catatan hutang & piutang yang masih aktif',
      checked: settings.notifDebts !== false,
      Icon: Handshake,
    },
    {
      key: 'remindersEnabled' as const,
      label: 'Berulang',
      desc: 'Pengingat H-1 sebelum jadwal rutin & cicilan jatuh tempo',
      checked: settings.remindersEnabled,
      Icon: Repeat,
    },
    {
      key: 'notifInvestments' as const,
      label: 'Investasi',
      desc: 'Pembaruan kurs pasar & pengingat evaluasi portofolio',
      checked: Boolean(settings.notifInvestments),
      Icon: TrendingUp,
    },
    {
      key: 'notifWeeklySummary' as const,
      label: 'Ringkasan mingguan',
      desc: 'Rekap arus kas mingguan & progres streak harian',
      checked: settings.notifWeeklySummary !== false,
      Icon: BarChart3,
    },
  ];

  const switchTrack = (checked: boolean) =>
    `relative h-7 w-12 shrink-0 rounded-full transition-colors ${
      checked
        ? 'bg-saku-lime'
        : surface.isDarkSheet
          ? 'bg-white/15'
          : 'bg-neutral-300'
    }`;

  const switchThumb = (checked: boolean) =>
    `absolute top-1 left-1 h-5 w-5 rounded-full transition-transform ${
      checked ? 'translate-x-5 bg-[#0E1109]' : 'translate-x-0 bg-white'
    }`;

  const permissionLabel =
    permission === 'granted'
      ? 'Izin Notifikasi Aktif'
      : permission === 'denied'
        ? 'Izin Diblokir Browser'
        : permission === 'unsupported'
          ? 'Mode Browser Terbatas'
          : 'Notifikasi Belum Aktif';

  const modal = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[52] flex items-end sm:items-center justify-center pt-[max(env(safe-area-inset-top,0px),16px)] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pengaturan Notifikasi"
          data-testid="notification-settings-modal"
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
            className={`relative z-10 flex max-h-full sm:max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] shadow-2xl ${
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

            <div className="flex items-center justify-between px-5 pt-3 pb-2 shrink-0">
              <h2 className={`font-display text-lg font-extrabold tracking-tight ${surface.primaryText}`}>
                Pengaturan Notifikasi
              </h2>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Tutup pengaturan notifikasi"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${surface.iconCircle}`}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-safe space-y-4">
              {/* Permission Card */}
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${
                  permission === 'granted'
                    ? surface.isDarkSheet
                      ? 'border-saku-lime/40 bg-saku-lime/12'
                      : 'border-emerald-200 bg-emerald-50'
                    : surface.isDarkSheet
                      ? 'border-white/10 bg-white/[0.05]'
                      : 'border-neutral-200 bg-[#F7F8F5]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E1109] text-saku-lime">
                    <Bell className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className={`text-xs font-extrabold ${surface.primaryText}`}>
                      {permissionLabel}
                    </p>
                    <p className={`text-[11px] leading-snug ${surface.secondaryText}`}>
                      {permission === 'granted'
                        ? 'Perangkat siap menerima pengingat Saku.'
                        : 'Izinkan notifikasi agar pengingat H-1 tagihan muncul tepat waktu.'}
                    </p>
                  </div>
                </div>
                {permission !== 'granted' && (
                  <button
                    type="button"
                    data-testid="notif-request-permission-btn"
                    onClick={() => void handleEnablePermission()}
                    className="h-9 shrink-0 rounded-full bg-saku-lime px-3.5 text-xs font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
                  >
                    Aktifkan
                  </button>
                )}
              </div>

              {notice && (
                <p
                  role="status"
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold ${
                    surface.isDarkSheet ? 'bg-white/10 text-saku-lime' : 'bg-neutral-100 text-neutral-800'
                  }`}
                >
                  {notice}
                </p>
              )}

              {/* 5 Granular Toggles */}
              <div
                className={`divide-y rounded-3xl px-4 ${surface.divider} ${
                  surface.isDarkSheet
                    ? 'border border-white/10 bg-white/[0.04]'
                    : 'border border-neutral-200 bg-[#F7F8F5]'
                }`}
              >
                {toggleRows.map(({ key, label, desc, checked, Icon }) => (
                  <div key={key} className="flex items-center justify-between gap-3 py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className={`h-4.5 w-4.5 shrink-0 ${surface.secondaryText}`} />
                      <div className="min-w-0">
                        <p className={`text-sm font-bold ${surface.primaryText}`}>{label}</p>
                        <p className={`text-xs leading-snug ${surface.secondaryText}`}>{desc}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      aria-label={label}
                      data-testid={`notif-toggle-${key}`}
                      onClick={() => onUpdateSettings({ [key]: !checked })}
                      className={switchTrack(checked)}
                    >
                      <span className={switchThumb(checked)} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Bank & e-Wallet Notification Capture card */}
              <button
                type="button"
                data-testid="notif-settings-open-capture"
                onClick={() => {
                  if (onOpenNotificationCapture) {
                    onClose();
                    onOpenNotificationCapture();
                    return;
                  }
                  if (!getNativeFeatureStatus('notification_listener').available) {
                    setNotice(getWebUnavailableMessage('notification_listener', settings.language));
                  }
                }}
                className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                  surface.isDarkSheet
                    ? 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                    : 'border-neutral-200 bg-neutral-50 hover:bg-neutral-100/80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      surface.isDarkSheet
                        ? 'bg-saku-lime/15 text-saku-lime'
                        : 'bg-[#0E1109] text-saku-lime'
                    }`}
                  >
                    <Smartphone className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`text-xs font-extrabold ${surface.primaryText}`}>
                        Catat dari notifikasi bank &amp; e-wallet
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          surface.isDarkSheet
                            ? 'bg-saku-lime/20 text-saku-lime'
                            : 'bg-[#0E1109] text-saku-lime'
                        }`}
                      >
                        {getNativeFeatureStatus('notification_listener').available
                          ? 'Atur Aplikasi'
                          : 'Khusus Android · Uji Teks'}
                      </span>
                    </div>
                    <p className={`mt-1 text-xs leading-relaxed ${surface.secondaryText}`}>
                      Pilih aplikasi m-banking &amp; e-wallet untuk dicatat otomatis di Android, atau
                      tempel teks notifikasi langsung di perangkat ini. Kode OTP, gagal bayar, &amp;
                      promo diabaikan.
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modal;
  return createPortal(modal, document.body);
}
