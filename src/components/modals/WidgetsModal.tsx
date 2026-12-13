import { AlertCircle, Check, Plus, Smartphone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  AssetItem,
  DebtRecord,
  MonthlySummary,
  RecurringItem,
  SavingsGoal,
  Transaction,
  Wallet,
  WidgetSize,
  WidgetThemeMode,
} from '../../types/finance';
import { triggerHaptic } from '../../utils/haptics';
import {
  isAndroidCapacitorRuntime,
  SakuWidget,
  syncNativeAndroidWidget,
} from '../../services/nativeAndroidBridge';
import {
  getNativeFeatureStatus,
  getWebUnavailableMessage,
} from '../../utils/platformCapabilities';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import {
  buildLiveWidgetData,
  parsePinnedWidgetIds,
  togglePinnedWidgetId,
  WIDGET_CATALOG,
  type WidgetId,
} from '../../utils/widgets';
import { SakuWidgetCard } from '../widgets/SakuWidgetCards';
import { SettingsFullModalShell } from './SettingsFullModalShell';

interface WidgetsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  summary: MonthlySummary;
  wallets: Wallet[];
  transactions: Transaction[];
  recurringItems: RecurringItem[];
  savingsGoals: SavingsGoal[];
  assets?: AssetItem[];
  debts?: DebtRecord[];
  streakDays?: number;
  isBalanceHidden?: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onWidgetAction: (id: WidgetId) => void;
  onNotify?: (message: string) => void;
}

export function WidgetsModal({
  isOpen,
  settings,
  summary,
  wallets,
  transactions,
  recurringItems,
  savingsGoals,
  assets = [],
  debts = [],
  streakDays = 1,
  isBalanceHidden = false,
  onClose,
  onUpdateSettings,
  onWidgetAction,
  onNotify,
}: WidgetsModalProps) {
  const isEn = settings.language === 'English';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isDark = surface.isDarkSheet;

  const [sizeFilter, setSizeFilter] = useState<'all' | WidgetSize>('all');
  const [platformNotice, setPlatformNotice] = useState<string | null>(null);

  const widgetTheme: WidgetThemeMode = settings.widgetTheme ?? (isDark ? 'dark' : 'light');
  const widgetStatus = getNativeFeatureStatus('home_widget');
  const isNativeAndroid = widgetStatus.available;

  const pinnedIds = useMemo(
    () => parsePinnedWidgetIds(settings.pinnedWidgetIds),
    [settings.pinnedWidgetIds]
  );

  useEffect(() => {
    if (!isOpen) setPlatformNotice(null);
  }, [isOpen]);

  const snapshot = useMemo(
    () =>
      buildLiveWidgetData({
        summary,
        wallets,
        transactions,
        recurringItems,
        savingsGoals,
        assets,
        debts,
        language: settings.language,
      }),
    [summary, wallets, transactions, recurringItems, savingsGoals, assets, debts, settings.language]
  );

  const visibleCatalog = useMemo(
    () =>
      sizeFilter === 'all'
        ? WIDGET_CATALOG
        : WIDGET_CATALOG.filter((item) => item.size === sizeFilter),
    [sizeFilter]
  );

  const handleInstallToPhoneHome = async (id: WidgetId) => {
    if (!isNativeAndroid) {
      triggerHaptic('warning');
      const msg = getWebUnavailableMessage('home_widget', settings.language);
      setPlatformNotice(msg);
      return;
    }

    triggerHaptic('success');
    const nextPinned = togglePinnedWidgetId(settings.pinnedWidgetIds, id);
    onUpdateSettings({ pinnedWidgetIds: nextPinned });
    const nowPinned = parsePinnedWidgetIds(nextPinned).includes(id);

    if (isAndroidCapacitorRuntime()) {
      void syncNativeAndroidWidget({
        summary,
        streakDays,
        isBalanceHidden,
        widgetTheme,
        language: settings.language,
      });

      if (nowPinned) {
        try {
          const pinRes = await SakuWidget.requestPinWidget();
          if (pinRes.requested) {
            const msg = isEn
              ? 'Widget sync updated. Confirm placement in your Android launcher.'
              : 'Widget disinkronkan. Konfirmasi pemasangan pada layar beranda Android kamu.';
            setPlatformNotice(msg);
            onNotify?.(msg);
            return;
          }
        } catch {
          // Fall through to standard message
        }
      }
    }

    const msg = nowPinned
      ? isEn
        ? 'Widget added. You can also place "Ringkasan Saku" from Android home screen widgets.'
        : 'Widget aktif. Kamu juga bisa menambah "Ringkasan Saku" lewat menu Widget di layar beranda HP.'
      : isEn
        ? 'Widget removed from pinned list.'
        : 'Widget dilepas dari daftar beranda HP.';
    setPlatformNotice(msg);
  };

  return (
    <SettingsFullModalShell
      isOpen={isOpen}
      title={isEn ? 'Phone Home Widgets' : 'Widget Beranda HP'}
      theme={settings.theme}
      onClose={onClose}
      testId="widgets-gallery-modal"
    >
      <div className="space-y-4">
        {/* Heading + Platform Capability Note */}
        <div className="space-y-2.5">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight">
              {isEn ? 'Android Launcher Widgets' : 'Widget Layar Beranda HP'}
            </h3>
            <p className={`text-xs leading-relaxed ${surface.secondaryText}`}>
              {isEn
                ? 'Preview Light & Dark styles for widgets pinned on your Android home screen.'
                : 'Pratinjau variasi Terang & Gelap untuk widget yang dipasang di beranda HP Android.'}
            </p>
          </div>

          <div
            data-testid="widget-platform-banner"
            className={`flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-xs leading-relaxed ${
              isNativeAndroid
                ? isDark
                  ? 'border-saku-lime/30 bg-saku-lime/10 text-white'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : isDark
                  ? 'border-amber-400/25 bg-amber-500/10 text-amber-100'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            <Smartphone
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                isNativeAndroid
                  ? isDark
                    ? 'text-saku-lime'
                    : 'text-emerald-700'
                  : isDark
                    ? 'text-amber-300'
                    : 'text-amber-700'
              }`}
            />
            <div className="min-w-0">
              <p className="font-extrabold">
                {isNativeAndroid
                  ? isEn
                    ? 'Saku Android App Active'
                    : 'Aplikasi Android Saku Aktif'
                  : isEn
                    ? 'Preview Mode (Web Browser)'
                    : 'Mode Pratinjau Web · Khusus Aplikasi Android'}
              </p>
              <p className="mt-0.5 opacity-85">
                {isNativeAndroid
                  ? isEn
                    ? `${pinnedIds.length} widgets configured for your Android home screen.`
                    : `${pinnedIds.length} widget aktif siap disematkan ke beranda HP.`
                  : isEn
                    ? 'Pinning widgets onto your phone home screen is only available in the Saku Android app.'
                    : 'Pemasangan widget ke beranda HP hanya tersedia saat memakai aplikasi Android Saku (APK).'}
              </p>
            </div>
          </div>

          {platformNotice && (
            <div
              role="status"
              data-testid="widget-unavailable-notice"
              className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-semibold leading-relaxed ${
                isDark
                  ? 'border-rose-400/35 bg-rose-500/15 text-rose-100'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>{platformNotice}</span>
            </div>
          )}
        </div>

        {/* Light / Dark Segmented Switcher */}
        <div
          className={`grid grid-cols-2 rounded-full p-1 ${
            isDark ? 'bg-white/[0.08] ring-1 ring-white/10' : 'bg-[#E5E7E1]'
          }`}
        >
          {(['light', 'dark'] as const).map((mode) => {
            const active = widgetTheme === mode;
            return (
              <button
                key={mode}
                type="button"
                data-testid={`widget-theme-${mode}`}
                onClick={() => {
                  onUpdateSettings({ widgetTheme: mode });
                  if (isAndroidCapacitorRuntime()) {
                    void syncNativeAndroidWidget({
                      summary,
                      streakDays,
                      isBalanceHidden,
                      widgetTheme: mode,
                      language: settings.language,
                    });
                  }
                }}
                className={`h-10 rounded-full text-sm font-bold transition-all ${
                  active
                    ? isDark
                      ? 'bg-saku-lime text-[var(--saku-accent-fg)] shadow-xs'
                      : 'bg-white text-neutral-900 shadow-xs'
                    : isDark
                      ? 'text-white/75 hover:text-white'
                      : 'text-neutral-700 hover:text-neutral-900'
                }`}
              >
                {mode === 'light' ? (isEn ? 'Light' : 'Terang') : isEn ? 'Dark' : 'Gelap'}
              </button>
            );
          })}
        </div>

        {/* Size Filter Strip */}
        <div className="flex flex-wrap gap-2">
          {([
            { id: 'all', label: isEn ? 'All Sizes' : 'Semua Ukuran' },
            { id: 'small', label: isEn ? 'Small 1×1' : 'Kecil 1×1' },
            { id: 'medium', label: isEn ? 'Medium 2×1' : 'Sedang 2×1' },
            { id: 'large', label: isEn ? 'Large 2×2' : 'Besar 2×2' },
          ] as const).map((tab) => {
            const active = sizeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSizeFilter(tab.id)}
                className={`h-9 rounded-full px-3.5 text-xs font-bold transition-colors ${
                  active
                    ? isDark
                      ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                      : 'bg-[#0E1109] text-white'
                    : isDark
                      ? 'bg-white/[0.07] text-white/75 hover:bg-white/12'
                      : 'bg-white text-neutral-700 ring-1 ring-black/[0.06] hover:bg-neutral-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Preview Stage Container */}
        <div
          className={`rounded-[30px] p-4 sm:p-5 ${
            isDark ? 'bg-[#171B11] ring-1 ring-white/[0.07]' : 'bg-[#EAECE6] ring-1 ring-black/[0.04]'
          }`}
        >
          <div className="grid grid-cols-2 gap-3.5">
            {visibleCatalog.map((item) => {
              const isPinned = isNativeAndroid && pinnedIds.includes(item.id);
              const isWide = item.size !== 'small';

              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-2 ${isWide ? 'col-span-2' : 'col-span-1'}`}
                >
                  <SakuWidgetCard
                    id={item.id}
                    snapshot={snapshot}
                    widgetTheme={widgetTheme}
                    language={settings.language}
                    isBalanceHidden={isBalanceHidden}
                    onAction={(widgetId) => {
                      onClose();
                      onWidgetAction(widgetId);
                    }}
                  />

                  <div
                    className={`flex gap-2 px-1 ${
                      isWide
                        ? 'items-center justify-between'
                        : 'flex-col items-center text-center'
                    }`}
                  >
                    <span
                      className={`text-xs font-bold leading-snug ${surface.secondaryText} ${
                        isWide ? 'truncate' : ''
                      }`}
                    >
                      {isEn ? item.titleEn : item.titleId}
                      {isWide ? ` · ${item.sizeLabel}` : ''}
                    </span>

                    <button
                      type="button"
                      data-testid={`widget-pin-toggle-${item.id}`}
                      onClick={() => handleInstallToPhoneHome(item.id)}
                      className={`inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-full px-3 text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                        isPinned
                          ? 'bg-saku-lime text-[var(--saku-accent-fg)]'
                          : isDark
                            ? 'bg-white/12 text-white hover:bg-white/18'
                            : 'bg-white text-neutral-800 ring-1 ring-black/[0.08] hover:bg-neutral-50'
                      }`}
                    >
                      {isPinned ? (
                        <Check className="h-3 w-3 stroke-[2.8]" />
                      ) : (
                        <Plus className="h-3 w-3 stroke-[2.5]" />
                      )}
                      <span>
                        {isPinned
                          ? isEn
                            ? 'Pinned'
                            : 'Terpasang'
                          : isEn
                            ? 'Pin to Phone'
                            : 'Pasang di HP'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </SettingsFullModalShell>
  );
}
