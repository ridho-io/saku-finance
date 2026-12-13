import { Capacitor, registerPlugin } from '@capacitor/core';
import type { MonthlySummary, WidgetThemeMode } from '../types/finance';
import { formatIDR } from '../utils/formatters';
import { getCapacitorPlatformName } from '../utils/platformCapabilities';

export interface NativeNfcAvailability {
  hasHardware: boolean;
  enabled: boolean;
}

export interface NativeNfcCardEvent {
  uidHex: string;
  cardNumber: string;
  provider: string;
  balanceReadable: boolean;
  balance: number;
  techs?: string[];
  note: string;
}

interface SakuNfcPluginContract {
  isAvailable(): Promise<NativeNfcAvailability>;
  openNfcSettings(): Promise<void>;
  startScan(): Promise<{ scanning: boolean }>;
  stopScan(): Promise<void>;
  addListener(
    eventName: 'nfcCardDetected',
    listenerFunc: (event: NativeNfcCardEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
  addListener(
    eventName: 'nfcError',
    listenerFunc: (event: { message: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

interface SakuWidgetPluginContract {
  updateSummary(options: {
    totalBalanceFormatted: string;
    expenseFormatted: string;
    budgetLabel: string;
    streakDays: number;
    isHidden: boolean;
    widgetTheme: WidgetThemeMode;
  }): Promise<{ updated: boolean }>;
  requestPinWidget(): Promise<{ supported: boolean; requested: boolean }>;
}

export interface NativeCapturedNotificationItem {
  id: string;
  appId: string;
  packageName: string;
  text: string;
  postTime: number;
}

interface SakuNotifCapturePluginContract {
  getPermissionStatus(): Promise<{ granted: boolean; enabled: boolean }>;
  openListenerSettings(): Promise<void>;
  setConfig(options: {
    enabled: boolean;
    selectedAppIds: string[];
  }): Promise<{ saved: boolean }>;
  consumePendingNotifications(): Promise<{ items: NativeCapturedNotificationItem[] }>;
  addListener(
    eventName: 'notificationCaptured',
    listenerFunc: (item: NativeCapturedNotificationItem) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

interface SakuFileSharePluginContract {
  shareText(options: { title: string; text: string }): Promise<{ shared: boolean }>;
  shareTextFile(options: {
    filename: string;
    content: string;
    mimeType: string;
    title?: string;
  }): Promise<{ shared: boolean; filename: string }>;
  shareBase64File(options: {
    filename: string;
    base64Data: string;
    mimeType: string;
    title?: string;
  }): Promise<{ shared: boolean; filename: string }>;
  saveToDownloads(options: {
    filename: string;
    mimeType: string;
    content?: string;
    base64Data?: string;
  }): Promise<{ saved: boolean; location: string }>;
}

export const SakuNfc = registerPlugin<SakuNfcPluginContract>('SakuNfc');
export const SakuWidget = registerPlugin<SakuWidgetPluginContract>('SakuWidget');
export const SakuNotifCapture = registerPlugin<SakuNotifCapturePluginContract>('SakuNotifCapture');
export const SakuFileShare = registerPlugin<SakuFileSharePluginContract>('SakuFileShare');

export function isAndroidCapacitorRuntime(): boolean {
  return Capacitor.isNativePlatform() && getCapacitorPlatformName() === 'android';
}

export async function syncNativeAndroidWidget(params: {
  summary: MonthlySummary;
  streakDays: number;
  isBalanceHidden: boolean;
  widgetTheme?: WidgetThemeMode;
  language?: 'Indonesia' | 'English';
}): Promise<void> {
  if (!isAndroidCapacitorRuntime()) return;

  const isEn = params.language === 'English';
  const budgetPct =
    params.summary.monthlyBudget > 0
      ? Math.round((params.summary.monthlyExpense / params.summary.monthlyBudget) * 100)
      : 0;
  const budgetLabel =
    params.summary.monthlyBudget > 0
      ? isEn
        ? `Budget ${budgetPct}% used`
        : `Anggaran ${budgetPct}% terpakai`
      : isEn
        ? 'Tap to view insights'
        : 'Ketuk untuk ringkasan';

  try {
    await SakuWidget.updateSummary({
      totalBalanceFormatted: formatIDR(params.summary.totalBalance),
      expenseFormatted: `${isEn ? 'Spent' : 'Keluar'}: ${formatIDR(params.summary.monthlyExpense)}`,
      budgetLabel,
      streakDays: Math.max(1, params.streakDays),
      isHidden: params.isBalanceHidden,
      widgetTheme: params.widgetTheme ?? 'dark',
    });
  } catch {
    // Safe fallback if widget provider is unavailable
  }
}

export async function exportTextDocument(params: {
  filename: string;
  content: string;
  mimeType: string;
  title?: string;
}): Promise<{ ok: boolean; mode: 'android-downloads' | 'android-share' | 'web-download'; location?: string }> {
  if (isAndroidCapacitorRuntime()) {
    try {
      const saved = await SakuFileShare.saveToDownloads({
        filename: params.filename,
        mimeType: params.mimeType,
        content: params.content,
      });
      if (saved.saved) {
        return { ok: true, mode: 'android-downloads', location: saved.location };
      }
    } catch {
      // Fallback to native Android Share Sheet
    }

    try {
      await SakuFileShare.shareTextFile({
        filename: params.filename,
        content: params.content,
        mimeType: params.mimeType,
        title: params.title ?? params.filename,
      });
      return { ok: true, mode: 'android-share' };
    } catch {
      return { ok: false, mode: 'android-share' };
    }
  }

  const blob = new Blob([params.content], { type: params.mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, mode: 'web-download' };
}

export async function exportBase64Image(params: {
  filename: string;
  dataUrl: string;
  title?: string;
}): Promise<{ ok: boolean; mode: 'android-downloads' | 'android-share' | 'web-download'; location?: string }> {
  if (isAndroidCapacitorRuntime()) {
    try {
      const saved = await SakuFileShare.saveToDownloads({
        filename: params.filename,
        mimeType: 'image/png',
        base64Data: params.dataUrl,
      });
      if (saved.saved) {
        return { ok: true, mode: 'android-downloads', location: saved.location };
      }
    } catch {
      // Fall back to Share Sheet
    }

    try {
      await SakuFileShare.shareBase64File({
        filename: params.filename,
        base64Data: params.dataUrl,
        mimeType: 'image/png',
        title: params.title ?? params.filename,
      });
      return { ok: true, mode: 'android-share' };
    } catch {
      return { ok: false, mode: 'android-share' };
    }
  }

  const a = document.createElement('a');
  a.href = params.dataUrl;
  a.download = params.filename;
  a.click();
  return { ok: true, mode: 'web-download' };
}

export async function shareTextNativeOrWeb(params: {
  title: string;
  text: string;
}): Promise<'shared' | 'clipboard'> {
  if (isAndroidCapacitorRuntime()) {
    try {
      await SakuFileShare.shareText(params);
      return 'shared';
    } catch {
      // Fall through to navigator.share / clipboard
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: params.title,
        text: params.text,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw err;
      }
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(params.text);
  }
  return 'clipboard';
}
