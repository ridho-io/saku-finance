import type { EmoneyCardScan } from '../types/finance';

export type NfcRuntimeMode = 'capacitor-android' | 'web-nfc' | 'preview-simulation';

export const SUPPORTED_EMONEY_PROVIDERS = [
  'mandiri e-money',
  'BCA Flazz',
  'BNI TapCash',
  'JakCard',
  'MegaCash',
  'KMT Commuter',
] as const;

const PREVIEW_CARDS: Array<Omit<EmoneyCardScan, 'lastUpdated'>> = [
  {
    provider: 'mandiri e-money',
    cardNumber: '6032 •••• •••• 8491',
    balance: 148500,
    accentGradient: 'linear-gradient(135deg, #003D79 0%, #0A5EB0 58%, #F4B41A 140%)',
  },
  {
    provider: 'BCA Flazz',
    cardNumber: '5290 •••• •••• 2317',
    balance: 92000,
    accentGradient: 'linear-gradient(135deg, #005AA7 0%, #0C7FD6 68%, #22D3EE 135%)',
  },
  {
    provider: 'BNI TapCash',
    cardNumber: '7546 •••• •••• 4108',
    balance: 64500,
    accentGradient: 'linear-gradient(135deg, #EA580C 0%, #F97316 65%, #0F766E 140%)',
  },
  {
    provider: 'KMT Commuter',
    cardNumber: '1009 •••• •••• 7734',
    balance: 47000,
    accentGradient: 'linear-gradient(135deg, #991B1B 0%, #DC2626 65%, #F59E0B 140%)',
  },
];

export function detectNfcRuntimeMode(): NfcRuntimeMode {
  if (typeof window === 'undefined') return 'preview-simulation';
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
    NDEFReader?: unknown;
  };
  if (win.Capacitor?.isNativePlatform?.() && win.Capacitor.getPlatform?.() === 'android') {
    return 'capacitor-android';
  }
  if ('NDEFReader' in win) {
    return 'web-nfc';
  }
  return 'preview-simulation';
}

export function simulateEmoneyScan(cardIndex = 0): EmoneyCardScan {
  const picked = PREVIEW_CARDS[Math.abs(cardIndex) % PREVIEW_CARDS.length];
  return {
    ...picked,
    lastUpdated: 'Baru saja · NFC Preview',
  };
}
