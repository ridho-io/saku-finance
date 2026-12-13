import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { AppThemeMode } from '../types/finance';
import { parseSakuDeepLink, type SakuDeepLinkAction } from '../utils/deepLinks';

let splashHidden = false;

export async function syncNativeSystemBars(theme: AppThemeMode): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const isLight = theme === 'light';
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: isLight ? Style.Light : Style.Dark });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: isLight ? '#F4F5F2' : '#0E1109' });
    }
  } catch {
    // Safe fallback if status bar plugin is unavailable in browser/older webview
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (splashHidden || !Capacitor.isNativePlatform()) return;
  splashHidden = true;
  try {
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // Safe no-op
  }
}

export function registerAndroidBackHandler(handlers: {
  onHandleInAppBack: () => boolean;
}): () => void {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  void CapacitorApp.addListener('backButton', () => {
    const openDialogs = document.querySelectorAll('[role="dialog"]');
    if (openDialogs.length > 0) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return;
    }

    if (handlers.onHandleInAppBack()) {
      return;
    }

    void CapacitorApp.minimizeApp().catch(() => {
      void CapacitorApp.exitApp();
    });
  })
    .then((handle) => {
      if (removed) {
        void handle.remove();
      } else {
        listenerHandle = handle;
      }
    })
    .catch(() => {
      // Safe no-op
    });

  return () => {
    removed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
    }
  };
}

export function registerNativeLaunchAndDeepLinks(handlers: {
  onDeepLink: (action: SakuDeepLinkAction) => void;
  onAppResume?: () => void;
}): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  const handles: Array<{ remove: () => Promise<void> }> = [];

  void CapacitorApp.getLaunchUrl()
    .then((launch) => {
      if (removed || !launch?.url) return;
      const action = parseSakuDeepLink(launch.url);
      if (action) handlers.onDeepLink(action);
    })
    .catch(() => {
      // Safe no-op
    });

  void CapacitorApp.addListener('appUrlOpen', (event) => {
    if (removed) return;
    const action = parseSakuDeepLink(event.url);
    if (action) handlers.onDeepLink(action);
  })
    .then((h) => {
      if (removed) void h.remove();
      else handles.push(h);
    })
    .catch(() => {
      // Safe no-op
    });

  void CapacitorApp.addListener('appStateChange', (state) => {
    if (removed || !state.isActive) return;
    handlers.onAppResume?.();
  })
    .then((h) => {
      if (removed) void h.remove();
      else handles.push(h);
    })
    .catch(() => {
      // Safe no-op
    });

  void LocalNotifications.addListener('localNotificationActionPerformed', () => {
    if (removed) return;
    handlers.onDeepLink({ type: 'navigate', tab: 'more', moreSection: 'subscriptions' });
  })
    .then((h) => {
      if (removed) void h.remove();
      else handles.push(h);
    })
    .catch(() => {
      // Safe no-op
    });

  return () => {
    removed = true;
    for (const h of handles) {
      void h.remove();
    }
  };
}
