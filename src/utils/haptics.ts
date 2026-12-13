import { Capacitor } from '@capacitor/core';

export type HapticType = 'tap' | 'toggle' | 'dismiss' | 'success' | 'warning';

export type HapticPattern = number | readonly number[];

export type VibrateFn = (pattern: VibratePattern) => boolean;

/**
 * Subtle tactile vibration durations (in ms) tuned for mobile Android/Capacitor UX.
 * Kept short (6-16ms pulses) so interactions feel crisp rather than noisy.
 */
export const HAPTIC_PATTERNS: Record<HapticType, HapticPattern> = {
  dismiss: 6,
  tap: 8,
  toggle: 10,
  success: [10, 28, 16],
  warning: [14, 24, 10],
};

let globalHapticsEnabled = true;

type NativeHapticsModule = typeof import('@capacitor/haptics');
let nativeHapticsPromise: Promise<NativeHapticsModule | null> | null = null;

function getNativeHaptics(): Promise<NativeHapticsModule | null> {
  if (!nativeHapticsPromise) {
    nativeHapticsPromise = import('@capacitor/haptics').catch(() => null);
  }
  return nativeHapticsPromise;
}

function triggerNativeCapacitorHaptic(type: HapticType): void {
  void getNativeHaptics().then((mod) => {
    if (!mod) return;
    const { Haptics, ImpactStyle, NotificationType } = mod;
    if (type === 'success') {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      return;
    }
    if (type === 'warning') {
      void Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
      return;
    }
    const style =
      type === 'dismiss'
        ? ImpactStyle.Light
        : type === 'toggle'
          ? ImpactStyle.Medium
          : ImpactStyle.Light;
    void Haptics.impact({ style }).catch(() => {});
  });
}

export function syncGlobalHapticsEnabled(enabled: boolean): void {
  globalHapticsEnabled = Boolean(enabled);
}

export function isGlobalHapticsEnabled(): boolean {
  return globalHapticsEnabled;
}

export function isHapticsSupported(
  nav: { vibrate?: unknown } | undefined = typeof navigator !== 'undefined' ? navigator : undefined
): boolean {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    return true;
  }
  return Boolean(nav && typeof nav.vibrate === 'function');
}

export interface TriggerHapticOptions {
  enabled?: boolean;
  vibrate?: VibrateFn | null;
}

export function triggerHaptic(type: HapticType, options?: TriggerHapticOptions): boolean {
  const isEnabled = options?.enabled ?? globalHapticsEnabled;
  if (!isEnabled) return false;

  if (options?.vibrate === undefined && typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    triggerNativeCapacitorHaptic(type);
    return true;
  }

  const vibrateFn: VibrateFn | null =
    options?.vibrate !== undefined
      ? options.vibrate
      : typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
        ? navigator.vibrate.bind(navigator)
        : null;

  if (!vibrateFn) return false;

  const pattern = HAPTIC_PATTERNS[type];
  const payload: VibratePattern = Array.isArray(pattern) ? [...pattern] : (pattern as number);

  try {
    return Boolean(vibrateFn(payload));
  } catch {
    return false;
  }
}

export function runWithHaptic(type: HapticType, callback: () => void): () => void {
  return () => {
    triggerHaptic(type);
    callback();
  };
}
