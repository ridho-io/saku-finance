import { Capacitor, registerPlugin } from '@capacitor/core';

export type BiometricKind = 'fingerprint' | 'face' | 'biometric' | 'web-preview';

export interface BiometricCapability {
  runtime: 'capacitor-native' | 'webauthn' | 'web-preview';
  available: boolean;
  kind: BiometricKind;
  label: string;
}

export interface BiometricVerifyResult {
  success: boolean;
  method: 'capacitor-native' | 'webauthn' | 'pin-fallback' | 'web-preview';
  message: string;
}

interface NativeBiometricAvailableResult {
  isAvailable: boolean;
  biometryType?: number;
  errorCode?: number;
}

interface NativeBiometricPlugin {
  isAvailable(): Promise<NativeBiometricAvailableResult>;
  verifyIdentity(options: {
    reason?: string;
    title?: string;
    subtitle?: string;
    description?: string;
    negativeButtonText?: string;
    useFallback?: boolean;
  }): Promise<void>;
}

const NativeBiometric = registerPlugin<NativeBiometricPlugin>('NativeBiometric');

const PIN_STORAGE_KEY = 'saku_biometric_pin_v1';
const PATTERN_STORAGE_KEY = 'saku_security_pattern_v1';

export function getStoredSecurityPin(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PIN_STORAGE_KEY);
    return raw && /^\d{4,6}$/.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveStoredSecurityPin(pin: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!pin) {
      window.localStorage.removeItem(PIN_STORAGE_KEY);
      return;
    }
    const clean = pin.replace(/\D/g, '').slice(0, 6);
    if (clean.length >= 4) {
      window.localStorage.setItem(PIN_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage issues
  }
}

export function verifySecurityPin(inputPin: string): boolean {
  const stored = getStoredSecurityPin();
  if (!stored) return false;
  return inputPin.trim() === stored;
}

export function isValidSecurityPattern(pattern: number[]): boolean {
  if (!Array.isArray(pattern) || pattern.length < 4 || pattern.length > 9) return false;
  const seen = new Set<number>();
  for (const node of pattern) {
    if (!Number.isInteger(node) || node < 0 || node > 8 || seen.has(node)) {
      return false;
    }
    seen.add(node);
  }
  return true;
}

export function getStoredSecurityPattern(): number[] | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PATTERN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const nums = parsed.map((n) => Number(n));
    return isValidSecurityPattern(nums) ? nums : null;
  } catch {
    return null;
  }
}

export function saveStoredSecurityPattern(pattern: number[] | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!pattern) {
      window.localStorage.removeItem(PATTERN_STORAGE_KEY);
      return;
    }
    if (isValidSecurityPattern(pattern)) {
      window.localStorage.setItem(PATTERN_STORAGE_KEY, JSON.stringify(pattern));
    }
  } catch {
    // Ignore storage issues
  }
}

export function verifySecurityPattern(inputPattern: number[]): boolean {
  const stored = getStoredSecurityPattern();
  if (!stored || !isValidSecurityPattern(inputPattern)) return false;
  if (stored.length !== inputPattern.length) return false;
  return stored.every((val, idx) => val === inputPattern[idx]);
}

export async function checkBiometricCapability(): Promise<BiometricCapability> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await NativeBiometric.isAvailable();
      if (res.isAvailable) {
        // biometryType 2 = FaceID, 1 = TouchID / Fingerprint, 3+ = Iris/Multiple
        const kind: BiometricKind =
          res.biometryType === 2 ? 'face' : res.biometryType === 1 ? 'fingerprint' : 'biometric';
        return {
          runtime: 'capacitor-native',
          available: true,
          kind,
          label:
            kind === 'face'
              ? 'FaceID / Pengenalan Wajah'
              : kind === 'fingerprint'
                ? 'Sidik Jari (Fingerprint)'
                : 'Biometrik Perangkat (Capacitor)',
        };
      }
    } catch {
      // Fallback gracefully if plugin is not linked yet in Android shell
    }
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
  ) {
    try {
      const hasPlatform =
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (hasPlatform) {
        return {
          runtime: 'webauthn',
          available: true,
          kind: 'fingerprint',
          label: 'Biometrik Perangkat (WebAuthn)',
        };
      }
    } catch {
      // Ignore WebAuthn check failure
    }
  }

  return {
    runtime: 'web-preview',
    available: true,
    kind: 'web-preview',
    label: 'Simulasi Sidik Jari (Pratinjau Web)',
  };
}

export async function authenticateWithBiometric(): Promise<BiometricVerifyResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      await NativeBiometric.verifyIdentity({
        reason: 'Buka kunci Saku untuk melihat saldo dan transaksi',
        title: 'Keamanan Biometrik Saku',
        subtitle: 'Gunakan Sidik Jari atau FaceID',
        description: 'Lindungi data keuangan pribadimu',
        negativeButtonText: 'Gunakan PIN',
        useFallback: true,
      });
      return {
        success: true,
        method: 'capacitor-native',
        message: 'Identitas terverifikasi.',
      };
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Verifikasi biometrik dibatalkan atau gagal.';
      return {
        success: false,
        method: 'capacitor-native',
        message: msg,
      };
    }
  }

  // Web preview fallback: simulate sensor verification latency smoothly
  await new Promise((resolve) => window.setTimeout(resolve, 420));
  return {
    success: true,
    method: 'web-preview',
    message: 'Terverifikasi (Mode Pratinjau Web · Di Android APK memakai sensor Sidik Jari/FaceID).',
  };
}
