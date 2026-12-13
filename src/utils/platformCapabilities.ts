import { Capacitor } from '@capacitor/core';

export type NativeHardwareFeature =
  | 'home_widget'
  | 'nfc_emoney'
  | 'biometric_hardware'
  | 'notification_listener'
  | 'quick_tile';

export interface PlatformFeatureStatus {
  available: boolean;
  runtime: 'capacitor-android' | 'capacitor-ios' | 'web-hardware' | 'web-browser';
  unavailableMessageId: string;
  unavailableMessageEn: string;
}

export function isNativeCapacitorApp(): boolean {
  try {
    if (typeof window !== 'undefined') {
      const winCap = (
        window as unknown as {
          Capacitor?: { isNativePlatform?: () => boolean };
        }
      ).Capacitor;
      if (typeof winCap?.isNativePlatform === 'function') {
        return Boolean(winCap.isNativePlatform());
      }
    }
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getCapacitorPlatformName(): 'android' | 'ios' | 'web' {
  try {
    if (typeof window !== 'undefined') {
      const winCap = (
        window as unknown as {
          Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
        }
      ).Capacitor;
      if (winCap?.isNativePlatform?.() && typeof winCap.getPlatform === 'function') {
        const p = winCap.getPlatform();
        if (p === 'android' || p === 'ios') return p;
      }
    }
    if (Capacitor.isNativePlatform()) {
      const p = Capacitor.getPlatform();
      if (p === 'android' || p === 'ios') return p;
    }
  } catch {
    // fallback to web
  }
  return 'web';
}

export function hasWebNfcApi(): boolean {
  if (typeof window === 'undefined') return false;
  return 'NDEFReader' in window;
}

export function getNativeFeatureStatus(feature: NativeHardwareFeature): PlatformFeatureStatus {
  const platform = getCapacitorPlatformName();
  const isAndroid = platform === 'android';
  const isNative = platform === 'android' || platform === 'ios';

  switch (feature) {
    case 'home_widget':
      if (isAndroid) {
        return {
          available: true,
          runtime: 'capacitor-android',
          unavailableMessageId: '',
          unavailableMessageEn: '',
        };
      }
      return {
        available: false,
        runtime: isNative ? 'capacitor-ios' : 'web-browser',
        unavailableMessageId:
          'Maaf, fitur ini tidak tersedia di web. Pasang Widget Beranda HP hanya dapat digunakan saat Saku berjalan sebagai aplikasi Android.',
        unavailableMessageEn:
          'Sorry, this feature is not available on the web. Android home screen widgets can only be pinned inside the Saku Android app.',
      };

    case 'nfc_emoney':
      if (isAndroid) {
        return {
          available: true,
          runtime: 'capacitor-android',
          unavailableMessageId: '',
          unavailableMessageEn: '',
        };
      }
      if (hasWebNfcApi()) {
        return {
          available: true,
          runtime: 'web-hardware',
          unavailableMessageId: '',
          unavailableMessageEn: '',
        };
      }
      return {
        available: false,
        runtime: isNative ? 'capacitor-ios' : 'web-browser',
        unavailableMessageId:
          'Maaf, fitur ini tidak tersedia di web atau perangkat ini tidak mendukung NFC. Gunakan aplikasi Android Saku pada HP dengan NFC aktif.',
        unavailableMessageEn:
          'Sorry, this feature is not available on the web or this browser lacks NFC support. Use the Saku Android app on an NFC-enabled phone.',
      };

    case 'biometric_hardware':
      if (isNative) {
        return {
          available: true,
          runtime: platform === 'ios' ? 'capacitor-ios' : 'capacitor-android',
          unavailableMessageId: '',
          unavailableMessageEn: '',
        };
      }
      return {
        available: false,
        runtime: 'web-browser',
        unavailableMessageId:
          'Maaf, sensor biometrik perangkat tidak tersedia di web. Kunci Sidik Jari/Wajah aktif di aplikasi Android; di web gunakan PIN Saku atau Pola Saku.',
        unavailableMessageEn:
          'Sorry, device biometric hardware is not available on the web. Fingerprint/Face unlock works in the Saku Android app; please use Saku PIN or Pattern here.',
      };

    case 'notification_listener':
      if (isAndroid) {
        return {
          available: true,
          runtime: 'capacitor-android',
          unavailableMessageId: '',
          unavailableMessageEn: '',
        };
      }
      return {
        available: false,
        runtime: isNative ? 'capacitor-ios' : 'web-browser',
        unavailableMessageId:
          'Maaf, fitur ini tidak tersedia di web. Pembacaan notifikasi otomatis m-banking & e-wallet membutuhkan izin Android di aplikasi Saku.',
        unavailableMessageEn:
          'Sorry, this feature is not available on the web. Automatic bank & e-wallet notification capture requires Android permissions in the Saku app.',
      };

    case 'quick_tile':
      if (isAndroid) {
        return {
          available: true,
          runtime: 'capacitor-android',
          unavailableMessageId: '',
          unavailableMessageEn: '',
        };
      }
      return {
        available: false,
        runtime: isNative ? 'capacitor-ios' : 'web-browser',
        unavailableMessageId:
          'Maaf, fitur ini tidak tersedia di web. Quick Settings Tile Android hanya aktif saat Saku terpasang sebagai aplikasi Android.',
        unavailableMessageEn:
          'Sorry, this feature is not available on the web. Android Quick Settings Tiles are only active in the Saku Android app.',
      };
  }
}

export function getWebUnavailableMessage(
  feature: NativeHardwareFeature,
  language: 'Indonesia' | 'English' = 'Indonesia'
): string {
  const status = getNativeFeatureStatus(feature);
  return language === 'English' ? status.unavailableMessageEn : status.unavailableMessageId;
}
