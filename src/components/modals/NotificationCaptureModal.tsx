import {
  ArrowDown,
  Check,
  ClipboardPaste,
  ListChecks,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NewTransactionInput } from '../../hooks/usePrototypeFinance';
import {
  isAndroidCapacitorRuntime,
  SakuNotifCapture,
} from '../../services/nativeAndroidBridge';
import type { AppSettings, Transaction, Wallet } from '../../types/finance';
import { formatIDR } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import {
  loadNotificationCapturePrefs,
  NOTIFICATION_SAMPLE_PRESETS,
  NOTIFICATION_SOURCE_APPS,
  parseBankNotificationText,
  saveNotificationCapturePrefs,
  type CapturedNotificationLog,
  type NotificationAppId,
  type NotificationCapturePrefs,
} from '../../utils/notificationCapture';
import {
  getNativeFeatureStatus,
  getWebUnavailableMessage,
} from '../../utils/platformCapabilities';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { SettingsFullModalShell } from './SettingsFullModalShell';

interface NotificationCaptureModalProps {
  isOpen: boolean;
  canGoBack?: boolean;
  settings: AppSettings;
  wallets: Wallet[];
  transactions: Transaction[];
  onClose: () => void;
  onRecordTransaction: (input: NewTransactionInput) => Transaction | undefined;
  onUndoTransaction: (txId: string) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export function NotificationCaptureModal({
  isOpen,
  canGoBack = false,
  settings,
  wallets,
  transactions,
  onClose,
  onRecordTransaction,
  onUndoTransaction,
  onEditTransaction,
}: NotificationCaptureModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;
  const listenerStatus = getNativeFeatureStatus('notification_listener');
  const isAndroidNative = isAndroidCapacitorRuntime();

  const [prefs, setPrefs] = useState<NotificationCapturePrefs>(() => loadNotificationCapturePrefs());
  const [nativePermissionGranted, setNativePermissionGranted] = useState<boolean>(false);
  const [rawText, setRawText] = useState('');
  const [statusFeedback, setStatusFeedback] = useState<{
    tone: 'neutral' | 'filtered' | 'success' | 'web-gate';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const loaded = loadNotificationCapturePrefs();
    setPrefs(loaded);
    setStatusFeedback(null);

    if (!isAndroidNative) return;
    let active = true;
    void SakuNotifCapture.getPermissionStatus()
      .then((res) => {
        if (active) setNativePermissionGranted(Boolean(res.granted));
      })
      .catch(() => undefined);

    void SakuNotifCapture.setConfig({
      enabled: loaded.enabled,
      selectedAppIds: loaded.selectedAppIds,
    }).catch(() => undefined);

    const handleLiveSync = () => {
      if (!active) return;
      setPrefs(loadNotificationCapturePrefs());
      void SakuNotifCapture.getPermissionStatus()
        .then((res) => {
          if (active) setNativePermissionGranted(Boolean(res.granted));
        })
        .catch(() => undefined);
    };

    window.addEventListener('saku:notif-captured', handleLiveSync);
    window.addEventListener('focus', handleLiveSync);

    return () => {
      active = false;
      window.removeEventListener('saku:notif-captured', handleLiveSync);
      window.removeEventListener('focus', handleLiveSync);
    };
  }, [isOpen, isAndroidNative]);

  const updatePrefs = (updater: (prev: NotificationCapturePrefs) => NotificationCapturePrefs) => {
    setPrefs((prev) => {
      const next = updater(prev);
      saveNotificationCapturePrefs(next);
      if (isAndroidNative) {
        void SakuNotifCapture.setConfig({
          enabled: next.enabled,
          selectedAppIds: next.selectedAppIds,
        }).catch(() => undefined);
      }
      return next;
    });
  };

  const toggleApp = (appId: NotificationAppId) => {
    triggerHaptic('tap');
    updatePrefs((prev) => {
      const exists = prev.selectedAppIds.includes(appId);
      const nextIds = exists
        ? prev.selectedAppIds.filter((id) => id !== appId)
        : [...prev.selectedAppIds, appId];
      return {
        ...prev,
        selectedAppIds: nextIds.length > 0 ? nextIds : prev.selectedAppIds,
      };
    });
  };

  const handleToggleBackgroundListener = async () => {
    if (!listenerStatus.available) {
      triggerHaptic('warning');
      setStatusFeedback({
        tone: 'web-gate',
        message: getWebUnavailableMessage('notification_listener', settings.language),
      });
      return;
    }

    if (isAndroidNative && !prefs.enabled) {
      try {
        const perm = await SakuNotifCapture.getPermissionStatus();
        setNativePermissionGranted(perm.granted);
        if (!perm.granted) {
          triggerHaptic('warning');
          setStatusFeedback({
            tone: 'neutral',
            message: isEn
              ? 'Enable Notification Access for Saku in Android Settings so bank alerts can be captured automatically.'
              : 'Izinkan Akses Notifikasi untuk Saku di Pengaturan Android agar notifikasi bank dapat dibaca otomatis.',
          });
          await SakuNotifCapture.openListenerSettings();
          return;
        }
      } catch {
        // Proceed with local config update
      }
    }

    triggerHaptic('toggle');
    updatePrefs((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  const handleParseAndRecord = () => {
    const parsed = parseBankNotificationText({
      text: rawText,
      allowedAppIds: prefs.selectedAppIds,
      wallets,
    });

    if (parsed.status !== 'parsed') {
      triggerHaptic('warning');
      setStatusFeedback({
        tone: 'filtered',
        message: isEn ? parsed.reasonEn : parsed.reasonId,
      });
      return;
    }

    const created = onRecordTransaction({
      type: parsed.draft.type,
      amount: parsed.draft.amount,
      title: parsed.draft.title,
      categoryId: parsed.draft.categoryId,
      walletId: parsed.draft.walletId,
      dateISO: parsed.draft.dateISO,
      note: parsed.draft.note,
      includeInReport: true,
    });

    if (!created) return;

    const newLog: CapturedNotificationLog = {
      id: `cap-${Date.now()}`,
      txId: created.id,
      appId: parsed.app.id,
      appName: parsed.app.name,
      rawText: rawText.trim(),
      amount: created.amount,
      title: created.title,
      walletName: parsed.walletLabel,
      type: created.type,
      capturedAtISO: created.dateISO,
      status: 'recorded',
    };

    updatePrefs((prev) => ({
      ...prev,
      recentCaptured: [newLog, ...prev.recentCaptured].slice(0, 15),
    }));

    setRawText('');
    setStatusFeedback({
      tone: 'success',
      message: isEn
        ? `Recorded ${formatIDR(created.amount)} for ${created.title}.`
        : `Tercatat ${formatIDR(created.amount)} untuk ${created.title}.`,
    });
  };

  const handleUndoCaptured = (log: CapturedNotificationLog) => {
    const liveTx = transactions.find((t) => t.id === log.txId);
    if (liveTx) {
      onUndoTransaction(liveTx.id);
    }
    updatePrefs((prev) => ({
      ...prev,
      recentCaptured: prev.recentCaptured.map((item) =>
        item.id === log.id ? { ...item, status: 'undone' } : item
      ),
    }));
    setStatusFeedback({
      tone: 'neutral',
      message: isEn
        ? `Undid recorded entry "${log.title}".`
        : `Catatan "${log.title}" berhasil dibatalkan.`,
    });
  };

  const handleEditCaptured = (log: CapturedNotificationLog) => {
    const liveTx = transactions.find((t) => t.id === log.txId);
    if (!liveTx) {
      setStatusFeedback({
        tone: 'neutral',
        message: isEn
          ? 'This transaction was already removed from your wallet.'
          : 'Transaksi ini sudah tidak ada atau telah dihapus dari dompet.',
      });
      return;
    }
    onClose();
    onEditTransaction(liveTx);
  };

  const latestActiveCapture = prefs.recentCaptured.find(
    (c) => c.status === 'recorded' && transactions.some((t) => t.id === c.txId)
  );
  const latestSourceApp = latestActiveCapture
    ? NOTIFICATION_SOURCE_APPS.find((a) => a.id === latestActiveCapture.appId) ??
      NOTIFICATION_SOURCE_APPS[0]
    : NOTIFICATION_SOURCE_APPS[0];

  const cardCls = isDark
    ? 'rounded-[24px] bg-[#191D14] ring-1 ring-white/[0.08]'
    : 'rounded-[24px] bg-white shadow-2xs ring-1 ring-black/[0.05]';

  const switchTrack = (checked: boolean) =>
    `relative h-7 w-12 shrink-0 rounded-full transition-colors ${
      checked
        ? isDark
          ? 'bg-saku-lime/25 ring-1 ring-saku-lime/50'
          : 'bg-[#0E1109]'
        : isDark
          ? 'bg-white/15'
          : 'bg-neutral-200'
    }`;

  const switchThumb = (checked: boolean) =>
    `absolute top-1 left-1 h-5 w-5 rounded-full transition-transform ${
      checked ? 'translate-x-5 bg-saku-lime' : 'translate-x-0 bg-white shadow-xs'
    }`;

  const privacyBadgeCls = isDark
    ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400'
    : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E4F7EA] text-[#15803D]';

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      canGoBack={canGoBack}
      title={isEn ? 'Log from notifications' : 'Catat dari Notifikasi'}
      theme={settings.theme}
      onClose={onClose}
      testId="notification-capture-modal"
    >
      <div className="space-y-4">
        {/* Intro description */}
        <p className={`px-1 text-[15px] leading-relaxed font-medium ${surface.secondaryText}`}>
          {isEn
            ? 'Saku can log a payment the moment your bank or e-wallet app tells you about it.'
            : 'Saku dapat langsung mencatat transaksi begitu aplikasi bank atau e-wallet mengirim notifikasi pembayaran.'}
        </p>

        {/* Visual Flow Showcase (matches reference Worthful flow cleanly) */}
        <div className="space-y-1.5">
          {/* Card 1: Incoming bank/e-wallet notification */}
          <div className={`${cardCls} px-4 py-3.5`}>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 shrink-0 rounded-[4px]"
                style={{ backgroundColor: latestSourceApp.brandColor }}
                aria-hidden="true"
              />
              <span className={`text-xs font-bold ${surface.secondaryText}`}>
                {latestActiveCapture ? latestActiveCapture.appName : 'myBCA'}
              </span>
            </div>
            <p className="mt-1.5 text-[15px] font-extrabold leading-snug">
              {latestActiveCapture
                ? isEn
                  ? 'Notification detected'
                  : 'Notifikasi terdeteksi'
                : isEn
                  ? 'Transaction successful'
                  : 'Transaksi berhasil'}
            </p>
            <p className={`mt-0.5 truncate text-[13px] font-medium tabular-nums ${surface.secondaryText}`}>
              {latestActiveCapture
                ? latestActiveCapture.rawText
                : 'Rp45.000 · KOPI KENANGAN'}
            </p>
          </div>

          {/* Connector arrow */}
          <div className="flex justify-center py-0.5" aria-hidden="true">
            <ArrowDown className={`h-4 w-4 ${surface.mutedText}`} />
          </div>

          {/* Card 2: Recorded inside Saku with Undo & Edit */}
          <div className={`${cardCls} px-4 py-3.5`}>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] bg-[#14170F] text-[9px] font-black text-saku-lime ring-1 ring-white/10">
                S
              </span>
              <span className={`text-xs font-bold ${surface.secondaryText}`}>Saku</span>
            </div>
            <p className="mt-1.5 text-[15px] font-extrabold leading-snug tabular-nums">
              {latestActiveCapture
                ? `${isEn ? 'Recorded' : 'Tercatat'} ${formatIDR(latestActiveCapture.amount)}`
                : `${isEn ? 'Recorded' : 'Tercatat'} ${formatIDR(45000)}`}
            </p>
            <p className={`mt-0.5 text-[13px] font-medium ${surface.secondaryText}`}>
              {latestActiveCapture
                ? `${latestActiveCapture.title} · ${latestActiveCapture.walletName}`
                : 'Kopi Kenangan · BCA Debit'}
            </p>

            <div className="mt-2.5 flex items-center gap-4">
              <button
                type="button"
                data-testid="notif-preview-undo"
                onClick={() => {
                  if (latestActiveCapture) {
                    handleUndoCaptured(latestActiveCapture);
                  } else {
                    setStatusFeedback({
                      tone: 'neutral',
                      message: isEn
                        ? 'This is a live preview example. Paste or choose a sample below to record and undo a real entry.'
                        : 'Ini contoh alur pencatatan. Pilih atau tempel notifikasi di bawah untuk mencatat dan mencoba fitur Batalkan.',
                    });
                  }
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-extrabold transition-opacity hover:opacity-75"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isEn ? 'Undo' : 'Batalkan'}</span>
              </button>

              <button
                type="button"
                data-testid="notif-preview-edit"
                onClick={() => {
                  if (latestActiveCapture) {
                    handleEditCaptured(latestActiveCapture);
                  } else {
                    setStatusFeedback({
                      tone: 'neutral',
                      message: isEn
                        ? 'Once a notification is logged, tapping Edit opens it right in the transaction editor.'
                        : 'Setelah notifikasi tercatat, tombol Edit akan langsung membuka form ubah transaksi.',
                    });
                  }
                }}
                className="inline-flex min-h-[36px] items-center text-xs font-extrabold transition-opacity hover:opacity-75"
              >
                {isEn ? 'Edit' : 'Edit'}
              </button>
            </div>
          </div>
        </div>

        {/* 3 Privacy & Safety Guarantees */}
        <div className={`${cardCls} divide-y ${surface.divider} overflow-hidden`}>
          <div className="flex items-start gap-3.5 px-4 py-3.5">
            <span className={privacyBadgeCls}>
              <Smartphone className="h-4.5 w-4.5" />
            </span>
            <p className="text-[13px] font-semibold leading-snug">
              {isEn
                ? "Read on this phone only. Notification text never leaves your device; only transactions you keep sync to your account."
                : 'Dibaca di perangkat ini saja. Teks notifikasi tidak pernah dikirim ke server Saku; hanya transaksi yang kamu simpan yang tersinkron.'}
            </p>
          </div>

          <div className="flex items-start gap-3.5 px-4 py-3.5">
            <span className={privacyBadgeCls}>
              <ListChecks className="h-4.5 w-4.5" />
            </span>
            <p className="text-[13px] font-semibold leading-snug">
              {isEn
                ? "Only the apps you pick. Every other app's notifications are always ignored."
                : 'Hanya aplikasi yang kamu pilih. Notifikasi dari aplikasi lain seperti chat atau media sosial diabaikan.'}
            </p>
          </div>

          <div className="flex items-start gap-3.5 px-4 py-3.5">
            <span className={privacyBadgeCls}>
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <p className="text-[13px] font-semibold leading-snug">
              {isEn
                ? 'OTP codes, failed payments, and promotions are never logged.'
                : 'Kode OTP, pembayaran gagal, dan promo tidak pernah dicatat.'}
            </p>
          </div>
        </div>

        {/* Background Notification Listener Permission (honestly gated on Web) */}
        <div className={`${cardCls} p-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-extrabold">
                  {isEn ? 'Auto-Capture in Background' : 'Tangkap Otomatis di Latar Belakang'}
                </p>
                {!listenerStatus.available && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      isDark ? 'bg-saku-lime/15 text-saku-lime' : 'bg-[#0E1109] text-saku-lime'
                    }`}
                  >
                    {isEn ? 'Android App' : 'Khusus Android'}
                  </span>
                )}
              </div>
              <p className={`mt-1 text-xs leading-relaxed ${surface.secondaryText}`}>
                {listenerStatus.available
                  ? prefs.enabled && (!isAndroidNative || nativePermissionGranted)
                    ? isEn
                      ? 'Active for selected bank & e-wallet apps.'
                      : 'Aktif memantau aplikasi bank & e-wallet yang dipilih.'
                    : isEn
                      ? 'Enable Android notification listener access to capture payments automatically.'
                      : 'Aktifkan izin Notification Listener Android untuk mencatat pembayaran otomatis.'
                  : isEn
                    ? 'Background capture needs the Saku Android app. On Web, you can still test & log pasted notifications below.'
                    : 'Pembacaan otomatis di latar belakang hanya aktif di aplikasi Android. Di Web, kamu tetap bisa menempel teks notifikasi di bawah.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={listenerStatus.available && prefs.enabled && (!isAndroidNative || nativePermissionGranted)}
              aria-label={isEn ? 'Auto capture from notifications' : 'Catat otomatis dari notifikasi'}
              data-testid="notif-capture-bg-toggle"
              onClick={handleToggleBackgroundListener}
              className={switchTrack(listenerStatus.available && prefs.enabled && (!isAndroidNative || nativePermissionGranted))}
            >
              <span className={switchThumb(listenerStatus.available && prefs.enabled && (!isAndroidNative || nativePermissionGranted))} />
            </button>
          </div>

          {isAndroidNative && (
            <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 ${surface.divider}`}>
              <span className={`text-xs font-bold ${nativePermissionGranted ? 'text-emerald-500' : 'text-amber-500'}`}>
                {nativePermissionGranted
                  ? isEn
                    ? 'Android Notification Access: Granted'
                    : 'Izin Akses Notifikasi Android: Aktif'
                  : isEn
                    ? 'Android Notification Access: Not granted yet'
                    : 'Izin Akses Notifikasi Android: Belum diizinkan'}
              </span>
              <button
                type="button"
                data-testid="notif-open-android-settings"
                onClick={() => void SakuNotifCapture.openListenerSettings().catch(() => undefined)}
                className={`min-h-[36px] rounded-full px-3.5 text-xs font-extrabold transition-colors ${
                  nativePermissionGranted
                    ? isDark
                      ? 'bg-white/10 text-white hover:bg-white/15'
                      : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                    : 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
                }`}
              >
                {nativePermissionGranted
                  ? isEn
                    ? 'Manage Access'
                    : 'Kelola Izin'
                  : isEn
                    ? 'Grant Notification Access'
                    : 'Buka Pengaturan Akses'}
              </button>
            </div>
          )}
        </div>

        {/* Bank & e-Wallet App Allowlist */}
        <div className={`${cardCls} p-4 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold">
                {isEn ? 'Selected Bank & e-Wallet Apps' : 'Aplikasi Bank & e-Wallet yang Dipilih'}
              </h3>
              <p className={`text-xs ${surface.secondaryText}`}>
                {prefs.selectedAppIds.length}{' '}
                {isEn ? 'apps allowed for on-device capture' : 'aplikasi diizinkan untuk dicatat'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NOTIFICATION_SOURCE_APPS.map((app) => {
              const selected = prefs.selectedAppIds.includes(app.id);
              return (
                <button
                  key={app.id}
                  type="button"
                  data-testid={`notif-app-${app.id}`}
                  aria-pressed={selected}
                  onClick={() => toggleApp(app.id)}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors ${
                    selected
                      ? isDark
                        ? 'bg-saku-lime/15 text-white ring-1 ring-saku-lime/55'
                        : 'bg-[#0E1109] text-white'
                      : isDark
                        ? 'bg-white/[0.05] text-white/75 hover:bg-white/[0.09]'
                        : 'bg-[#F4F5F2] text-neutral-700 hover:bg-neutral-200/70'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: app.brandColor }}
                    />
                    <span className="truncate">{app.name}</span>
                  </span>
                  {selected && (
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        selected ? 'text-saku-lime' : ''
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive On-Device Paste & Parse Section */}
        <div className={`${cardCls} p-4 space-y-3`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-saku-lime text-[var(--saku-accent-fg)]">
              <ClipboardPaste className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold">
                {isEn ? 'Log or Test Notification Text' : 'Catat atau Uji Teks Notifikasi'}
              </h3>
              <p className={`text-xs ${surface.secondaryText}`}>
                {isEn
                  ? 'Paste a bank/e-wallet alert to parse and record it directly into your wallet.'
                  : 'Tempel teks notifikasi bank/e-wallet untuk diproses & dicatat ke dompetmu.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {NOTIFICATION_SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`notif-preset-${preset.id}`}
                onClick={() => {
                  triggerHaptic('tap');
                  setRawText(preset.text);
                  setStatusFeedback(null);
                }}
                className={`min-h-[34px] rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  isDark
                    ? 'bg-white/[0.07] text-white/85 hover:bg-white/[0.12]'
                    : 'bg-[#F1F3EE] text-neutral-800 hover:bg-neutral-200'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={rawText}
            data-testid="notif-capture-input"
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              isEn
                ? 'Example: myBCA: Transaksi berhasil Rp45.000 · KOPI KENANGAN'
                : 'Contoh: myBCA: Transaksi berhasil Rp45.000 · KOPI KENANGAN'
            }
            className={`w-full rounded-2xl border px-3.5 py-3 text-sm font-medium outline-none transition-colors ${
              isDark
                ? 'border-white/12 bg-black/30 text-white placeholder:text-white/35 focus:border-saku-lime/60'
                : 'border-neutral-200 bg-[#F7F8F5] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900'
            }`}
          />

          {statusFeedback && (
            <div
              role="status"
              data-testid="notif-capture-feedback"
              className={`flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold leading-relaxed ${
                statusFeedback.tone === 'success'
                  ? isDark
                    ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                    : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                  : statusFeedback.tone === 'filtered' || statusFeedback.tone === 'web-gate'
                    ? isDark
                      ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                      : 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                    : isDark
                      ? 'bg-white/[0.08] text-white/85'
                      : 'bg-neutral-100 text-neutral-800'
              }`}
            >
              {statusFeedback.tone === 'filtered' || statusFeedback.tone === 'web-gate' ? (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{statusFeedback.message}</span>
            </div>
          )}

          <button
            type="button"
            data-testid="notif-capture-submit"
            disabled={!rawText.trim()}
            onClick={handleParseAndRecord}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-saku-lime px-5 text-sm font-extrabold text-[var(--saku-accent-fg)] transition-transform active:scale-[0.985] hover:bg-saku-lime-hover disabled:opacity-45"
          >
            <span>{isEn ? 'Parse & Record Transaction' : 'Proses & Catat Transaksi'}</span>
          </button>
        </div>

        {/* Recent Captured History */}
        {prefs.recentCaptured.length > 0 && (
          <div className={`${cardCls} overflow-hidden divide-y ${surface.divider}`}>
            <div className="px-4 py-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider opacity-70">
                {isEn ? 'Recent Captured Entries' : 'Riwayat Tercatat dari Notifikasi'}
              </h3>
            </div>
            {prefs.recentCaptured.slice(0, 5).map((item) => {
              const stillExists =
                item.status === 'recorded' && transactions.some((t) => t.id === item.txId);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">
                      {item.title}{' '}
                      <span className="font-bold tabular-nums">
                        · {formatIDR(item.amount)}
                      </span>
                    </p>
                    <p className={`truncate text-xs ${surface.secondaryText}`}>
                      {item.appName} → {item.walletName}
                      {!stillExists ? ` · ${isEn ? 'Undone' : 'Dibatalkan'}` : ''}
                    </p>
                  </div>
                  {stillExists && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUndoCaptured(item)}
                        className={`min-h-[34px] rounded-full px-3 text-xs font-bold ${
                          isDark
                            ? 'bg-white/10 text-white hover:bg-white/15'
                            : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
                        }`}
                      >
                        {isEn ? 'Undo' : 'Batalkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditCaptured(item)}
                        className="min-h-[34px] rounded-full bg-saku-lime px-3 text-xs font-extrabold text-[var(--saku-accent-fg)]"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SettingsFullModalShell>
  );
}
