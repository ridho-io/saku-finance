import {
  ArrowLeft,
  ArrowUpDown,
  Bell,
  BellRing,
  BookOpen,
  ChevronRight,
  CreditCard,
  Fingerprint,
  HelpCircle,
  Info,
  LayoutGrid,
  Palette,
  SlidersHorizontal,
  Sparkles,
  User,
  Wand2,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { CloudSyncStatus } from '../../hooks/usePrototypeFinance';
import type { NotificationSyncResult } from '../../services/localNotifications';
import type { AppSettings, UserProfile } from '../../types/finance';
import { getTranslations } from '../../utils/i18n';
import { getNativeFeatureStatus } from '../../utils/platformCapabilities';
import { CURRENCY_CONFIGS } from '../../utils/preferences';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { parsePinnedWidgetIds } from '../../utils/widgets';
import { AccountSettingsModal } from '../modals/AccountSettingsModal';
import {
  AppearanceSettingsModal,
  FinanceSettingsModal,
} from '../modals/AppearanceFinanceModal';
import { AppLockModal } from '../modals/AppLockModal';
import { AutomationSettingsModal } from '../modals/AutomationSettingsModal';
import { DataExportModal } from '../modals/DataExportModal';
import { SettingsFullModalShell } from '../modals/SettingsFullModalShell';
import { PWAInstallButton } from '../shared/PWAInstallButton';
import {
  AppInfoContent,
  HelpCenterContent,
  SAKU_APP_VERSION,
  TutorialContent,
} from './SupportGuideViews';

export type ActiveSettingsModal =
  | null
  | 'account'
  | 'applock'
  | 'appearance'
  | 'finance'
  | 'automation'
  | 'data'
  | 'tutorial'
  | 'help'
  | 'about';

interface SettingsViewProps {
  profile: UserProfile;
  settings: AppSettings;
  showTicker: boolean;
  budgetCategoryCount: number;
  shortcutsCount?: number;
  notificationSync: NotificationSyncResult | null;
  cloudEmail?: string | null;
  cloudPhotoUrl?: string | null;
  cloudSyncStatus?: CloudSyncStatus;
  isGuestMode?: boolean;
  demoModeEnabled?: boolean;
  isAuthBusy?: boolean;
  onBindGoogle?: () => Promise<boolean>;
  onSignInGoogle?: () => Promise<boolean>;
  onSignOutCloud?: () => Promise<void>;
  onExitGuestToLogin?: () => void;
  onToggleDemoMode?: (enable: boolean) => Promise<void>;
  onBack: () => void;
  onOpenProfile: () => void;
  onOpenBudgeting: () => void;
  onOpenSubscriptions: () => void;
  onOpenNotificationSettings: () => void;
  onOpenNotificationCapture?: () => void;
  onOpenOnboarding: () => void;
  onOpenWidgets: () => void;
  onOpenShortcutsManager?: () => void;
  onOpenKiraChat?: () => void;
  onOpenAiEntryMode?: (mode: 'text' | 'voice' | 'scan') => void;
  onOpenShareReport?: () => void;
  onExportCsvReport?: () => void;
  onUpdateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'email'>>) => void;
  onToggleTicker: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onLockNow: () => void;
  onExportBackup: () => string;
  onImportBackup: (rawText: string, fileName?: string) => { ok: boolean; message: string };
  onResetAll: () => Promise<boolean> | boolean | void;
}

export function SettingsView({
  profile,
  settings,
  showTicker,
  budgetCategoryCount,
  shortcutsCount = 0,
  notificationSync,
  cloudEmail = null,
  cloudPhotoUrl = null,
  cloudSyncStatus = 'local',
  isGuestMode = false,
  demoModeEnabled = false,
  isAuthBusy = false,
  onBindGoogle,
  onSignInGoogle,
  onSignOutCloud,
  onExitGuestToLogin,
  onToggleDemoMode,
  onBack,
  onOpenProfile,
  onOpenBudgeting,
  onOpenSubscriptions,
  onOpenNotificationSettings,
  onOpenNotificationCapture,
  onOpenOnboarding,
  onOpenWidgets,
  onOpenShortcutsManager,
  onOpenKiraChat,
  onOpenAiEntryMode,
  onOpenShareReport,
  onExportCsvReport,
  onUpdateProfile,
  onToggleTicker,
  onUpdateSettings,
  onLockNow,
  onExportBackup,
  onImportBackup,
  onResetAll,
}: SettingsViewProps) {
  const [activeModal, setActiveModal] = useState<ActiveSettingsModal>(null);

  const t = getTranslations(settings.language).settings;
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDarkSurface = surface.isDarkSheet;

  const pinnedWidgetsCount = parsePinnedWidgetIds(settings.pinnedWidgetIds).length;
  const widgetCap = getNativeFeatureStatus('home_widget');
  const notifListenerCap = getNativeFeatureStatus('notification_listener');
  const showCardDetails = settings.showCardDetails ?? true;

  const sectionTitleCls = `mb-2 px-1 text-xs font-extrabold tracking-wide ${
    isDarkSurface ? 'text-white/60' : 'text-neutral-500'
  }`;

  const groupCardCls = surface.isDarkSheet
    ? 'divide-y divide-white/[0.08] rounded-[24px] bg-[#191D14] ring-1 ring-white/[0.08] overflow-hidden shadow-sm'
    : 'divide-y divide-neutral-100 rounded-[24px] bg-white shadow-2xs ring-1 ring-black/[0.04] overflow-hidden';

  const rowBtnCls =
    'flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors active:opacity-80';
  const rowTitleCls = `text-[15px] font-bold ${isDarkSurface ? 'text-white' : 'text-neutral-900'}`;
  const valueBadgeCls = `text-xs font-bold tabular-nums ${
    isDarkSurface ? 'text-white/55' : 'text-neutral-400'
  }`;
  const chevronCls = `h-4 w-4 shrink-0 ${isDarkSurface ? 'text-white/45' : 'text-neutral-400'}`;

  const switchTrack = (checked: boolean) =>
    `relative h-7 w-12 shrink-0 rounded-full transition-colors ${
      checked
        ? isDarkSurface
          ? 'bg-saku-lime/25 ring-1 ring-saku-lime/50'
          : 'bg-[#0E1109]'
        : isDarkSurface
          ? 'bg-white/15'
          : 'bg-neutral-200'
    }`;

  const switchThumb = (checked: boolean) =>
    `absolute top-1 left-1 h-5 w-5 rounded-full transition-transform ${
      checked ? 'translate-x-5 bg-saku-lime' : 'translate-x-0 bg-white shadow-xs'
    }`;

  const appLockStatusLabel = settings.appLockEnabled
    ? settings.appLockMethod === 'pin'
      ? 'PIN'
      : settings.appLockMethod === 'pattern'
        ? isEn
          ? 'Pattern'
          : 'Pola'
        : isEn
          ? 'On'
          : 'Aktif'
    : isEn
      ? 'Off'
      : 'Mati';

  const themeLabel =
    settings.theme === 'light'
      ? isEn
        ? 'Light'
        : 'Terang'
      : settings.theme === 'duotone'
        ? isEn
          ? 'Duotone'
          : 'Dua warna'
        : isEn
          ? 'Dark'
          : 'Gelap';

  return (
    <div
      data-testid="settings-view"
      className={`flex flex-1 flex-col ${
        surface.isDarkSheet
          ? 'bg-[#0E1109] text-white'
          : 'bg-[#F4F5F2] text-neutral-900'
      } lg:mx-auto lg:my-2 lg:w-full lg:max-w-5xl lg:rounded-[30px]`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 lg:px-6 pt-safe lg:pt-5 pb-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t.backToMore}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${surface.headerButton}`}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-extrabold tracking-tight">{t.title}</h1>
        </div>

        <span
          className={`text-xs font-bold tabular-nums ${
            isDarkSurface ? 'text-white/60' : 'text-neutral-500'
          }`}
        >
          {CURRENCY_CONFIGS[settings.currency].symbol} · {settings.language === 'English' ? 'EN' : 'ID'}
        </span>
      </div>

      {/* Centralized Grouped Hub */}
      <div className="flex-1 space-y-5 px-5 lg:px-6 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28">
        <div className="space-y-5 lg:grid lg:grid-cols-2 lg:gap-5 lg:space-y-0">
          {/* Group 1: Kenali Saku */}
          <section>
            <h2 className={sectionTitleCls}>{isEn ? 'Learn Saku' : 'Kenali Saku'}</h2>
            <div className={groupCardCls}>
              {onToggleDemoMode && (
                <div className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/12 text-pink-500">
                      <Wand2 className="h-4.5 w-4.5" />
                    </span>
                    <span className={rowTitleCls}>{t.demoMode}</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={demoModeEnabled}
                    aria-label={t.demoMode}
                    data-testid="toggle-demo-mode"
                    onClick={() => void onToggleDemoMode(!demoModeEnabled)}
                    className={switchTrack(demoModeEnabled)}
                  >
                    <span className={switchThumb(demoModeEnabled)} />
                  </button>
                </div>
              )}

              <button
                type="button"
                data-testid="settings-open-onboarding"
                onClick={onOpenOnboarding}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                    <Sparkles className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Replay the App Tour' : 'Putar Ulang Tur & Setup'}
                  </span>
                </div>
                <ChevronRight className={chevronCls} />
              </button>
            </div>
          </section>

          {/* Group 2: Akun & Keamanan */}
          <section>
            <h2 className={sectionTitleCls}>
              {isEn ? 'Account & Security' : 'Akun & Keamanan'}
            </h2>
            <div className={groupCardCls}>
              <button
                type="button"
                data-testid="settings-open-account"
                onClick={() => setActiveModal('account')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-500">
                    <User className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>{isEn ? 'Account' : 'Akun'}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`max-w-[140px] truncate ${valueBadgeCls}`}>
                    {cloudEmail ? profile.name : isEn ? 'Local' : 'Lokal'}
                  </span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>

              <button
                type="button"
                data-testid="settings-open-applock"
                onClick={() => setActiveModal('applock')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-500">
                    <Fingerprint className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>{isEn ? 'App Lock' : 'Kunci Aplikasi'}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={valueBadgeCls}>{appLockStatusLabel}</span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>

              <div className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                    <CreditCard className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Card Details' : 'Detail Kartu'}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={valueBadgeCls}>
                    {showCardDetails ? (isEn ? 'On' : 'On') : 'Off'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showCardDetails}
                    aria-label={isEn ? 'Show card details' : 'Tampilkan detail kartu'}
                    data-testid="toggle-card-details"
                    onClick={() => onUpdateSettings({ showCardDetails: !showCardDetails })}
                    className={switchTrack(showCardDetails)}
                  >
                    <span className={switchThumb(showCardDetails)} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Group 3: Pengaturan Aplikasi */}
          <section>
            <h2 className={sectionTitleCls}>
              {isEn ? 'App Settings' : 'Pengaturan Aplikasi'}
            </h2>
            <div className={groupCardCls}>
              <button
                type="button"
                data-testid="settings-open-appearance"
                onClick={() => setActiveModal('appearance')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                    <Palette className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>{t.appearance}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={valueBadgeCls}>{themeLabel}</span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>

              <button
                type="button"
                data-testid="settings-open-finance"
                onClick={() => setActiveModal('finance')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                    <SlidersHorizontal className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>{t.finance}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={valueBadgeCls}>
                    {isEn ? `Day ${settings.cycleStartDay}` : `Tgl ${settings.cycleStartDay}`}
                  </span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>

              <button
                type="button"
                data-testid="settings-open-automation"
                onClick={() => setActiveModal('automation')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                    <Zap className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Automation & Smart Entry' : 'Otomatisasi & Catat Cepat'}
                  </span>
                </div>
                <ChevronRight className={chevronCls} />
              </button>

              <button
                type="button"
                data-testid="settings-open-widgets"
                onClick={onOpenWidgets}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/12 text-teal-500">
                    <LayoutGrid className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Phone Home Widgets' : 'Widget Beranda HP'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={valueBadgeCls}>
                    {widgetCap.available
                      ? `${pinnedWidgetsCount} ${isEn ? 'pinned' : 'aktif'}`
                      : isEn
                        ? 'Android'
                        : 'Khusus Android'}
                  </span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>

              <button
                type="button"
                data-testid="settings-open-notif-capture"
                onClick={() => onOpenNotificationCapture?.()}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                    <BellRing className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Log from Notifications' : 'Catat dari Notifikasi'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={valueBadgeCls}>
                    {notifListenerCap.available
                      ? 'Bank & e-Wallet'
                      : isEn
                        ? 'Android'
                        : 'Khusus Android'}
                  </span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>

              <button
                type="button"
                data-testid="settings-open-notifications"
                onClick={onOpenNotificationSettings}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-500/12 text-pink-500">
                    <Bell className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Notification Preferences' : 'Atur Notifikasi'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={valueBadgeCls}>
                    {settings.remindersEnabled ? (isEn ? 'On' : 'Aktif') : 'Off'}
                  </span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>
            </div>
          </section>

          {/* Group 4: Manajemen Data */}
          <section>
            <h2 className={sectionTitleCls}>
              {isEn ? 'Data Management' : 'Manajemen Data'}
            </h2>
            <div className={groupCardCls}>
              <button
                type="button"
                data-testid="settings-open-data"
                onClick={() => setActiveModal('data')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                    <ArrowUpDown className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Export & Import Data' : 'Ekspor & Impor Data'}
                  </span>
                </div>
                <ChevronRight className={chevronCls} />
              </button>

              <div className="px-4">
                <PWAInstallButton
                  theme={settings.theme}
                  language={settings.language}
                  variant="row"
                />
              </div>
            </div>
          </section>

          {/* Group 5: Panduan & Info Aplikasi */}
          <section className="lg:col-span-2">
            <h2 className={sectionTitleCls}>
              {isEn ? 'Guide & App Info' : 'Panduan & Info Aplikasi'}
            </h2>
            <div className={groupCardCls}>
              <button
                type="button"
                data-testid="settings-open-tutorial"
                onClick={() => setActiveModal('tutorial')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime-500/15 text-emerald-600">
                    <BookOpen className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Guide & Tutorial' : 'Panduan & Tutorial'}
                  </span>
                </div>
                <ChevronRight className={chevronCls} />
              </button>

              <button
                type="button"
                data-testid="settings-open-help"
                onClick={() => setActiveModal('help')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                    <HelpCircle className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'Help Center & FAQ' : 'Pusat Bantuan & FAQ'}
                  </span>
                </div>
                <ChevronRight className={chevronCls} />
              </button>

              <button
                type="button"
                data-testid="settings-open-about"
                onClick={() => setActiveModal('about')}
                className={rowBtnCls}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-500/12 text-neutral-500">
                    <Info className="h-4.5 w-4.5" />
                  </span>
                  <span className={rowTitleCls}>
                    {isEn ? 'App Info & Version' : 'Info Aplikasi & Versi'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={valueBadgeCls}>v{SAKU_APP_VERSION}</span>
                  <ChevronRight className={chevronCls} />
                </div>
              </button>
            </div>
          </section>
        </div>

        <p className={`pt-2 text-center text-xs font-medium ${surface.mutedText}`}>
          SAKU {SAKU_APP_VERSION} ·{' '}
          {cloudEmail
            ? isEn
              ? '100% Free · Google Account Sync'
              : '100% Gratis · Sinkron Akun Google'
            : isEn
              ? '100% Free · Stored Locally on Device'
              : '100% Gratis · Tersimpan Lokal di Perangkat'}
        </p>
      </div>

      {/* Full-Screen Settings Modals */}
      <AccountSettingsModal
        isOpen={activeModal === 'account'}
        profile={profile}
        settings={settings}
        cloudEmail={cloudEmail}
        cloudPhotoUrl={cloudPhotoUrl}
        cloudSyncStatus={cloudSyncStatus}
        isGuestMode={isGuestMode}
        isAuthBusy={isAuthBusy}
        onClose={() => setActiveModal(null)}
        onUpdateProfile={onUpdateProfile}
        onOpenFullProfile={onOpenProfile}
        onBindGoogle={onBindGoogle}
        onSignInGoogle={onSignInGoogle}
        onSignOutCloud={onSignOutCloud}
        onExitGuestToLogin={onExitGuestToLogin}
        onResetAll={onResetAll}
      />

      <AppLockModal
        isOpen={activeModal === 'applock'}
        settings={settings}
        onClose={() => setActiveModal(null)}
        onUpdateSettings={onUpdateSettings}
        onLockNow={onLockNow}
      />

      <AppearanceSettingsModal
        isOpen={activeModal === 'appearance'}
        settings={settings}
        showTicker={showTicker}
        onClose={() => setActiveModal(null)}
        onToggleTicker={onToggleTicker}
        onUpdateSettings={onUpdateSettings}
      />

      <FinanceSettingsModal
        isOpen={activeModal === 'finance'}
        settings={settings}
        budgetCategoryCount={budgetCategoryCount}
        onClose={() => setActiveModal(null)}
        onUpdateSettings={onUpdateSettings}
        onOpenBudgeting={onOpenBudgeting}
      />

      <AutomationSettingsModal
        isOpen={activeModal === 'automation'}
        settings={settings}
        scheduledBillsCount={notificationSync?.scheduled.length ?? 0}
        shortcutsCount={shortcutsCount}
        pinnedWidgetsCount={pinnedWidgetsCount}
        onClose={() => setActiveModal(null)}
        onUpdateSettings={onUpdateSettings}
        onOpenAiEntryMode={(mode) => onOpenAiEntryMode?.(mode)}
        onOpenKiraChat={() => onOpenKiraChat?.()}
        onOpenShortcutsManager={() => onOpenShortcutsManager?.()}
        onOpenSubscriptions={onOpenSubscriptions}
        onOpenWidgetsGallery={onOpenWidgets}
        onOpenNotificationCapture={() => onOpenNotificationCapture?.()}
      />

      <DataExportModal
        isOpen={activeModal === 'data'}
        settings={settings}
        onClose={() => setActiveModal(null)}
        onExportJson={onExportBackup}
        onImportBackupOrCsv={onImportBackup}
        onExportCsvReport={() => onExportCsvReport?.()}
        onOpenShareReport={onOpenShareReport}
        onResetAll={onResetAll}
      />

      <SettingsFullModalShell
        isOpen={activeModal === 'tutorial'}
        title={isEn ? 'Guide & Tutorial' : 'Panduan & Tutorial'}
        theme={settings.theme}
        onClose={() => setActiveModal(null)}
        testId="settings-tutorial-modal"
      >
        <TutorialContent
          theme={settings.theme}
          language={settings.language}
          onOpenOnboarding={() => {
            setActiveModal(null);
            onOpenOnboarding();
          }}
          onOpenHelp={() => setActiveModal('help')}
        />
      </SettingsFullModalShell>

      <SettingsFullModalShell
        isOpen={activeModal === 'help'}
        title={isEn ? 'Help Center & FAQ' : 'Pusat Bantuan'}
        theme={settings.theme}
        onClose={() => setActiveModal(null)}
        testId="settings-help-modal"
      >
        <HelpCenterContent
          theme={settings.theme}
          language={settings.language}
          onOpenTutorial={() => setActiveModal('tutorial')}
          onExportBackup={onExportBackup}
        />
      </SettingsFullModalShell>

      <SettingsFullModalShell
        isOpen={activeModal === 'about'}
        title={isEn ? 'App Info & Version' : 'Info Aplikasi & Versi'}
        theme={settings.theme}
        onClose={() => setActiveModal(null)}
        testId="settings-about-modal"
      >
        <AppInfoContent
          theme={settings.theme}
          language={settings.language}
          onOpenTutorial={() => setActiveModal('tutorial')}
        />
      </SettingsFullModalShell>
    </div>
  );
}
