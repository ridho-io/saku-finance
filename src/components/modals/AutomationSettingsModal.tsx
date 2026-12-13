import {
  Bell,
  BellRing,
  ChevronRight,
  LayoutGrid,
  MessageSquareText,
  Mic,
  Repeat,
  ScanLine,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { AppSettings } from '../../types/finance';
import { getNativeFeatureStatus } from '../../utils/platformCapabilities';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { SettingsFullModalShell } from './SettingsFullModalShell';

interface AutomationSettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  scheduledBillsCount: number;
  shortcutsCount: number;
  pinnedWidgetsCount: number;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenAiEntryMode: (mode: 'text' | 'voice' | 'scan') => void;
  onOpenKiraChat: () => void;
  onOpenShortcutsManager: () => void;
  onOpenSubscriptions: () => void;
  onOpenWidgetsGallery: () => void;
  onOpenNotificationCapture: () => void;
}

export function AutomationSettingsModal({
  isOpen,
  settings,
  scheduledBillsCount,
  shortcutsCount,
  pinnedWidgetsCount,
  onClose,
  onUpdateSettings,
  onOpenAiEntryMode,
  onOpenKiraChat,
  onOpenShortcutsManager,
  onOpenSubscriptions,
  onOpenWidgetsGallery,
  onOpenNotificationCapture,
}: AutomationSettingsModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;
  const widgetStatus = getNativeFeatureStatus('home_widget');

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

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      title={isEn ? 'Automation & Smart Entry' : 'Otomatisasi & Catat Cepat'}
      theme={settings.theme}
      onClose={onClose}
      testId="automation-settings-modal"
    >
      <div className="space-y-4">
        {/* Top Highlight Card: Kira AI Assistant */}
        <div className={`${cardCls} flex items-center justify-between gap-3 p-4`}>
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saku-lime text-[var(--saku-accent-fg)]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-extrabold">Kira AI</p>
              <p className={`text-xs leading-snug ${surface.secondaryText}`}>
                {isEn
                  ? 'Parse receipts, paste bank messages, or speak naturally'
                  : 'Pahami pesan transfer, struk belanja & catatan suara'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenKiraChat();
            }}
            className="h-10 shrink-0 rounded-full bg-saku-lime px-4 text-xs font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
          >
            {isEn ? 'Open' : 'Buka'}
          </button>
        </div>

        {/* 2x2 Smart Entry Grid */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAiEntryMode('text');
            }}
            className={`${cardCls} flex flex-col justify-between p-4 text-left transition-transform active:scale-[0.98] min-h-[126px]`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                <MessageSquareText className="h-5 w-5" />
              </span>
              <ChevronRight className={`h-4 w-4 ${surface.mutedText}`} />
            </div>
            <div className="mt-4">
              <p className="text-[15px] font-extrabold leading-tight">
                {isEn ? 'Paste a message' : 'Tempel Pesan'}
              </p>
              <p className={`mt-1 text-xs font-medium ${surface.secondaryText}`}>
                {isEn ? 'Auto-extract bank/QRIS text' : 'Ubah teks transfer jadi transaksi'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAiEntryMode('scan');
            }}
            className={`${cardCls} flex flex-col justify-between p-4 text-left transition-transform active:scale-[0.98] min-h-[126px]`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                <ScanLine className="h-5 w-5" />
              </span>
              <ChevronRight className={`h-4 w-4 ${surface.mutedText}`} />
            </div>
            <div className="mt-4">
              <p className="text-[15px] font-extrabold leading-tight">
                {isEn ? 'Scan Receipt' : 'Pindai Struk'}
              </p>
              <p className={`mt-1 text-xs font-medium ${surface.secondaryText}`}>
                {isEn ? 'Camera or screenshot upload' : 'Dari kamera atau foto galeri'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShortcutsManager();
            }}
            className={`${cardCls} flex flex-col justify-between p-4 text-left transition-transform active:scale-[0.98] min-h-[126px]`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Zap className="h-5 w-5" />
              </span>
              <ChevronRight className={`h-4 w-4 ${surface.mutedText}`} />
            </div>
            <div className="mt-4">
              <p className="text-[15px] font-extrabold leading-tight">
                {isEn ? 'Quick Shortcuts' : 'Pintasan Cepat'}
              </p>
              <p className={`mt-1 text-xs font-medium tabular-nums ${surface.secondaryText}`}>
                {shortcutsCount} {isEn ? 'active on Home' : 'aktif di Beranda'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWidgetsGallery();
            }}
            className={`${cardCls} flex flex-col justify-between p-4 text-left transition-transform active:scale-[0.98] min-h-[126px]`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                <LayoutGrid className="h-5 w-5" />
              </span>
              <ChevronRight className={`h-4 w-4 ${surface.mutedText}`} />
            </div>
            <div className="mt-4">
              <p className="text-[15px] font-extrabold leading-tight">
                {isEn ? 'Phone Widgets' : 'Widget Beranda HP'}
              </p>
              <p className={`mt-1 text-xs font-medium tabular-nums ${surface.secondaryText}`}>
                {widgetStatus.available
                  ? `${pinnedWidgetsCount} ${isEn ? 'active on phone' : 'terpasang di HP'}`
                  : isEn
                    ? 'Android app only · Preview'
                    : 'Khusus Android · Pratinjau'}
              </p>
            </div>
          </button>
        </div>

        {/* Voice Entry & Notification Capture Controls */}
        <div className={`${cardCls} divide-y ${surface.divider} overflow-hidden`}>
          <button
            type="button"
            data-testid="automation-open-notif-capture"
            onClick={() => {
              onClose();
              onOpenNotificationCapture();
            }}
            className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <BellRing className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {isEn ? 'Log from Bank & e-Wallet Notifications' : 'Catat dari Notifikasi Bank & e-Wallet'}
                </p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn
                    ? 'Auto-log payments from myBCA, Livin, GoPay & more'
                    : 'Catat otomatis pembayaran myBCA, Livin, GoPay & lainnya'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAiEntryMode('voice');
            }}
            className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-500">
                <Mic className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {isEn ? 'Voice Quick Entry' : 'Catat Transaksi via Suara'}
                </p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn
                    ? 'Speak amount & category directly to record'
                    : 'Ucapkan nominal & kategori langsung tercatat'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>

          <div className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-500/12 text-pink-500">
                <Bell className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {isEn ? 'Bill & Subscription Reminders' : 'Pengingat Tagihan Otomatis'}
                </p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {settings.remindersEnabled
                    ? `${scheduledBillsCount} ${
                        isEn ? 'active bills scheduled' : 'tagihan rutin terjadwal'
                      }`
                    : isEn
                      ? 'Reminder alerts paused'
                      : 'Pengingat sedang dimatikan'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.remindersEnabled}
              onClick={() =>
                onUpdateSettings({ remindersEnabled: !settings.remindersEnabled })
              }
              className={switchTrack(settings.remindersEnabled)}
            >
              <span className={switchThumb(settings.remindersEnabled)} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSubscriptions();
            }}
            className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/12 text-teal-500">
                <Repeat className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {isEn ? 'Auto-Log Subscriptions & Bills' : 'Kelola Tagihan & Cicilan Otomatis'}
                </p>
                <p className={`text-xs ${surface.secondaryText}`}>
                  {isEn ? 'Configure recurring schedules' : 'Atur pencatatan rutin & cicilan'}
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 shrink-0 ${surface.mutedText}`} />
          </button>
        </div>

        <p className={`px-1 text-center text-xs leading-relaxed ${surface.mutedText}`}>
          {isEn
            ? 'Receipt images and pasted messages are processed only when you submit an entry.'
            : 'Foto struk dan teks pesan hanya diproses saat kamu memilih untuk mencatat transaksi.'}
        </p>
      </div>
    </SettingsFullModalShell>
  );
}
