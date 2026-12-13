import { CATEGORIES } from '../data/mockFinance';
import type { Category, TransactionType, Wallet } from '../types/finance';
import {
  normalizeParsedTransactionDraft,
  type ParsedTransactionDraft,
} from './aiDraftParser';
import { getLocalNowDateTimeISO } from './datePicker';

export type NotificationAppId =
  | 'mybca'
  | 'livin'
  | 'brimo'
  | 'wondr'
  | 'blu'
  | 'jago'
  | 'seabank'
  | 'gopay'
  | 'ovo'
  | 'dana'
  | 'shopeepay'
  | 'qris';

export interface NotificationSourceApp {
  id: NotificationAppId;
  name: string;
  shortLabel: string;
  kind: 'bank' | 'ewallet';
  brandColor: string;
  walletKeywords: string[];
  defaultWalletLabel: string;
}

export const NOTIFICATION_SOURCE_APPS: NotificationSourceApp[] = [
  {
    id: 'mybca',
    name: 'myBCA',
    shortLabel: 'BCA',
    kind: 'bank',
    brandColor: '#1B68E8',
    walletKeywords: ['bca', 'mybca'],
    defaultWalletLabel: 'BCA Debit',
  },
  {
    id: 'livin',
    name: "Livin' by Mandiri",
    shortLabel: 'MDR',
    kind: 'bank',
    brandColor: '#004B91',
    walletKeywords: ['mandiri', 'livin'],
    defaultWalletLabel: 'Mandiri',
  },
  {
    id: 'brimo',
    name: 'BRImo',
    shortLabel: 'BRI',
    kind: 'bank',
    brandColor: '#00529C',
    walletKeywords: ['bri', 'brimo'],
    defaultWalletLabel: 'BRI',
  },
  {
    id: 'wondr',
    name: 'wondr / BNI',
    shortLabel: 'BNI',
    kind: 'bank',
    brandColor: '#F26722',
    walletKeywords: ['bni', 'wondr'],
    defaultWalletLabel: 'BNI',
  },
  {
    id: 'blu',
    name: 'blu by BCA',
    shortLabel: 'BLU',
    kind: 'bank',
    brandColor: '#00A3E0',
    walletKeywords: ['blu'],
    defaultWalletLabel: 'blu',
  },
  {
    id: 'jago',
    name: 'Bank Jago',
    shortLabel: 'JAGO',
    kind: 'bank',
    brandColor: '#F59E0B',
    walletKeywords: ['jago'],
    defaultWalletLabel: 'Bank Jago',
  },
  {
    id: 'seabank',
    name: 'SeaBank',
    shortLabel: 'SEA',
    kind: 'bank',
    brandColor: '#EE4D2D',
    walletKeywords: ['seabank', 'sea'],
    defaultWalletLabel: 'SeaBank',
  },
  {
    id: 'gopay',
    name: 'GoPay',
    shortLabel: 'GP',
    kind: 'ewallet',
    brandColor: '#00AED6',
    walletKeywords: ['gopay', 'gojek'],
    defaultWalletLabel: 'GoPay',
  },
  {
    id: 'ovo',
    name: 'OVO',
    shortLabel: 'OVO',
    kind: 'ewallet',
    brandColor: '#4C3494',
    walletKeywords: ['ovo'],
    defaultWalletLabel: 'OVO',
  },
  {
    id: 'dana',
    name: 'DANA',
    shortLabel: 'DANA',
    kind: 'ewallet',
    brandColor: '#118EEA',
    walletKeywords: ['dana'],
    defaultWalletLabel: 'DANA',
  },
  {
    id: 'shopeepay',
    name: 'ShopeePay',
    shortLabel: 'SPAY',
    kind: 'ewallet',
    brandColor: '#EE4D2D',
    walletKeywords: ['shopeepay', 'spay', 'shopee'],
    defaultWalletLabel: 'ShopeePay',
  },
  {
    id: 'qris',
    name: 'QRIS Merchant',
    shortLabel: 'QRIS',
    kind: 'ewallet',
    brandColor: '#10B981',
    walletKeywords: ['qris'],
    defaultWalletLabel: 'QRIS',
  },
];

export interface CapturedNotificationLog {
  id: string;
  txId: string;
  appId: NotificationAppId;
  appName: string;
  rawText: string;
  amount: number;
  title: string;
  walletName: string;
  type: TransactionType;
  capturedAtISO: string;
  status: 'recorded' | 'undone';
}

export interface NotificationCapturePrefs {
  enabled: boolean;
  selectedAppIds: NotificationAppId[];
  recentCaptured: CapturedNotificationLog[];
}

export const NOTIF_CAPTURE_STORAGE_KEY = 'saku_notif_capture_prefs_v1';

const DEFAULT_PREFS: NotificationCapturePrefs = {
  enabled: false,
  selectedAppIds: ['mybca', 'livin', 'gopay', 'dana'],
  recentCaptured: [],
};

export function loadNotificationCapturePrefs(): NotificationCapturePrefs {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_PREFS;
    const raw = window.localStorage.getItem(NOTIF_CAPTURE_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationCapturePrefs>;
    const validIds = new Set(NOTIFICATION_SOURCE_APPS.map((a) => a.id));
    const selectedAppIds = Array.isArray(parsed.selectedAppIds)
      ? parsed.selectedAppIds.filter((id): id is NotificationAppId => validIds.has(id))
      : DEFAULT_PREFS.selectedAppIds;
    const recentCaptured = Array.isArray(parsed.recentCaptured)
      ? parsed.recentCaptured.slice(0, 15)
      : [];
    return {
      enabled: Boolean(parsed.enabled),
      selectedAppIds: selectedAppIds.length > 0 ? selectedAppIds : DEFAULT_PREFS.selectedAppIds,
      recentCaptured,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveNotificationCapturePrefs(prefs: NotificationCapturePrefs): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        NOTIF_CAPTURE_STORAGE_KEY,
        JSON.stringify({
          ...prefs,
          recentCaptured: prefs.recentCaptured.slice(0, 15),
        })
      );
    }
  } catch {
    // Ignore storage quota errors
  }
}

export interface NotificationSamplePreset {
  id: string;
  appId: NotificationAppId;
  label: string;
  text: string;
}

export const NOTIFICATION_SAMPLE_PRESETS: NotificationSamplePreset[] = [
  {
    id: 'bca-coffee',
    appId: 'mybca',
    label: 'myBCA · Kopi Kenangan',
    text: 'myBCA: Transaksi berhasil Rp45.000 · KOPI KENANGAN dengan BCA Debit',
  },
  {
    id: 'gopay-lunch',
    appId: 'gopay',
    label: 'GoPay · GoFood',
    text: 'GoPay: Pembayaran berhasil sebesar Rp58.500 di GOFOOD WARUNG NASI',
  },
  {
    id: 'livin-income',
    appId: 'livin',
    label: "Livin' · Dana Masuk",
    text: "Livin' by Mandiri: Dana masuk Rp1.250.000 dari PT KARYA DIGITAL",
  },
  {
    id: 'otp-guard',
    appId: 'mybca',
    label: 'Uji Filter OTP',
    text: 'myBCA: Kode OTP Anda adalah 482910. Jangan berikan kode rahasia ini kepada siapa pun.',
  },
];

export type NotificationParseResult =
  | {
      status: 'parsed';
      app: NotificationSourceApp;
      draft: ParsedTransactionDraft;
      walletLabel: string;
    }
  | {
      status: 'ignored_otp' | 'ignored_failed' | 'ignored_promo' | 'ignored_unselected' | 'unrecognized';
      reasonId: string;
      reasonEn: string;
    };

const OTP_PATTERN =
  /\b(otp|one[\s-]?time[\s-]?password|kode\s*(verifikasi|rahasia|keamanan|akses|token|pin)|pin\s*(transaksi|atm|kartu)|cvv|cvc|jangan\s*(berikan|bagikan)|do\s*not\s*share)\b/i;

const FAILED_PATTERN =
  /\b(gagal|failed|declined|ditolak|dibatalkan|canceled|cancelled|expired|kedaluwarsa|saldo\s*tidak\s*cukup|insufficient\s*(balance|funds)|tidak\s*dapat\s*diproses|timed?\s*out)\b/i;

const PROMO_PATTERN =
  /\b(promo|diskon|discount|voucher|kupon|penawaran\s*spesial|gratis\s*ongkir|klaim\s*sekarang|cashback\s*(hingga|s\.?d|sampai)|yuk\s*belanja|khusus\s*hari\s*ini)\b/i;

function detectSourceApp(
  textLower: string,
  explicitAppId?: NotificationAppId
): NotificationSourceApp {
  if (explicitAppId) {
    const found = NOTIFICATION_SOURCE_APPS.find((a) => a.id === explicitAppId);
    if (found) {
      // If text explicitly names another source brand cleanly, prefer text signal; else explicit
      for (const app of NOTIFICATION_SOURCE_APPS) {
        if (app.walletKeywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(textLower))) {
          return app;
        }
      }
      return found;
    }
  }

  for (const app of NOTIFICATION_SOURCE_APPS) {
    if (app.walletKeywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(textLower))) {
      return app;
    }
  }
  return NOTIFICATION_SOURCE_APPS[0];
}

function extractCurrencyAmount(text: string): { amount: number; matchedToken: string } | null {
  // Prioritize explicit currency prefixes (Rp45.000, Rp 45,000, IDR 125.000)
  const currencyMatch = text.match(
    /(?:rp\.?|idr)\s*(\d{1,3}(?:[.,]\d{3})+|\d{3,10})(?:[.,]\d{2})?/i
  );
  if (currencyMatch) {
    const cleanDigits = currencyMatch[1].replace(/[.,]/g, '');
    const amount = Number.parseInt(cleanDigits, 10);
    if (Number.isFinite(amount) && amount >= 500) {
      return { amount, matchedToken: currencyMatch[0] };
    }
  }

  // Fallback shorthand (45rb, 1.5jt)
  const unitMatch = text.match(/(\d+(?:[.,]\d{1,3})?)\s*(rb|ribu|jt|juta|k)\b/i);
  if (unitMatch) {
    const numeric = Number.parseFloat(unitMatch[1].replace(',', '.'));
    const unit = unitMatch[2].toLowerCase();
    const mult = unit === 'jt' || unit === 'juta' ? 1_000_000 : 1_000;
    const amount = Math.round(numeric * mult);
    if (Number.isFinite(amount) && amount >= 500) {
      return { amount, matchedToken: unitMatch[0] };
    }
  }

  return null;
}

function toReadableTitle(raw: string): string {
  return raw
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (/^[A-Z0-9]{2,4}$/.test(word) && /^(BCA|BRI|BNI|QRIS|PLN|PDAM|BPJS|PT|CV)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ')
    .trim();
}

function inferNotificationCategory(
  textLower: string,
  txType: TransactionType,
  categories: Category[]
): string {
  const rules: Array<{ type: 'expense' | 'income'; catId: string; pattern: RegExp }> = [
    {
      type: 'income',
      catId: 'salary',
      pattern: /\b(gaji|payroll|salary|thr|tunjangan)\b/i,
    },
    {
      type: 'income',
      catId: 'freelance',
      pattern: /\b(dana masuk|transfer masuk|diterima dari|fee|honor|komisi|freelance|pt )\b/i,
    },
    {
      type: 'income',
      catId: 'cashback',
      pattern: /\b(cashback|refund|bunga|dividen)\b/i,
    },
    {
      type: 'expense',
      catId: 'coffee',
      pattern: /\b(kopi|coffee|kenangan|starbucks|janji jiwa|fore|tuku|matcha|boba)\b/i,
    },
    {
      type: 'expense',
      catId: 'food',
      pattern: /\b(gofood|grabfood|shopeefood|warung|resto|makan|bakso|ayam|mie|cafe|bakery)\b/i,
    },
    {
      type: 'expense',
      catId: 'transport',
      pattern: /\b(gojek|grab|gocar|goride|maxim|pertamina|spbu|bensin|parkir|tol|kai|mrt|krl)\b/i,
    },
    {
      type: 'expense',
      catId: 'bills',
      pattern: /\b(pln|listrik|token|indihome|biznet|telkomsel|pulsa|pdam|bpjs|tagihan|cicilan)\b/i,
    },
    {
      type: 'expense',
      catId: 'shopping',
      pattern: /\b(indomaret|alfamart|alfamidi|superindo|tokopedia|shopee|lazada|blibli|uniqlo)\b/i,
    },
    {
      type: 'expense',
      catId: 'entertainment',
      pattern: /\b(xxi|cgv|netflix|spotify|youtube|bioskop|steam|playstation)\b/i,
    },
  ];

  for (const r of rules) {
    if (r.type === txType && r.pattern.test(textLower)) {
      if (categories.some((c) => c.id === r.catId)) return r.catId;
    }
  }
  return txType === 'income' ? 'freelance' : 'food';
}

function resolveMatchedWallet(app: NotificationSourceApp, wallets: Wallet[]): Wallet | undefined {
  for (const w of wallets) {
    const haystack = `${w.id} ${w.name} ${w.shortName} ${w.cardDesign ?? ''}`.toLowerCase();
    if (app.walletKeywords.some((kw) => haystack.includes(kw))) {
      return w;
    }
  }
  if (app.kind === 'ewallet') {
    const ew = wallets.find((w) => w.type === 'ewallet');
    if (ew) return ew;
  } else {
    const bk = wallets.find((w) => w.type === 'bank');
    if (bk) return bk;
  }
  return wallets[0];
}

function extractMerchantTitle(
  text: string,
  matchedToken: string,
  app: NotificationSourceApp,
  txType: TransactionType
): string {
  // Check explicit delimiter patterns first: "· KOPI KENANGAN", "di INDOMARET", "ke BUDI", "dari PT X"
  const middleDotMatch = text.match(/[·•|-]\s*([A-Za-z0-9 &'.-]{2,40})/);
  if (middleDotMatch) {
    const candidate = middleDotMatch[1]
      .replace(/\b(dengan|via|pakai|menggunakan)\b.*$/i, '')
      .trim();
    if (candidate && !/^(rp|idr|\d)/i.test(candidate)) {
      return toReadableTitle(candidate);
    }
  }

  const prepPattern =
    txType === 'income'
      ? /\b(?:dari|from)\s+([A-Za-z0-9 &'.-]{2,42}?)(?:\s+(?:via|ke|rekening|sebesar|rp|berhasil)\b|$)/i
      : /\b(?:di|ke|at|to|merchant)\s+([A-Za-z0-9 &'.-]{2,42}?)(?:\s+(?:via|dengan|pakai|menggunakan|berhasil|rp)\b|$)/i;
  const prepMatch = text.match(prepPattern);
  if (prepMatch) {
    const candidate = prepMatch[1].trim();
    if (candidate.length >= 2) {
      return txType === 'income'
        ? `Terima dari ${toReadableTitle(candidate)}`
        : toReadableTitle(candidate);
    }
  }

  // Fallback strip boilerplate
  let cleaned = text.replace(matchedToken, ' ');
  for (const kw of app.walletKeywords) {
    cleaned = cleaned.replace(new RegExp(`\\b${kw}\\b`, 'gi'), ' ');
  }
  cleaned = cleaned
    .replace(
      /\b(transaksi|pembayaran|transfer|berhasil|sukses|successful|payment|qris|debit|kredit|sebesar|dengan|kartu|rekening|by|mandiri|bca|bri|bni|anda|telah|tercatat)\b/gi,
      ' '
    )
    .replace(/[·•:|_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 2) {
    return toReadableTitle(cleaned.slice(0, 42));
  }

  return txType === 'income' ? `Dana masuk ${app.name}` : `Pembayaran ${app.name}`;
}

export function parseBankNotificationText(params: {
  text: string;
  appId?: NotificationAppId;
  allowedAppIds?: NotificationAppId[];
  wallets: Wallet[];
  categories?: Category[];
  nowISO?: string;
}): NotificationParseResult {
  const rawText = params.text.trim();
  if (!rawText) {
    return {
      status: 'unrecognized',
      reasonId: 'Teks notifikasi masih kosong.',
      reasonEn: 'Notification text is empty.',
    };
  }

  const lower = rawText.toLowerCase();

  if (OTP_PATTERN.test(lower)) {
    return {
      status: 'ignored_otp',
      reasonId: 'Diabaikan otomatis: pesan OTP, PIN, atau kode verifikasi tidak pernah dicatat.',
      reasonEn: 'Automatically ignored: OTP, PIN, or verification codes are never logged.',
    };
  }

  if (FAILED_PATTERN.test(lower)) {
    return {
      status: 'ignored_failed',
      reasonId: 'Diabaikan otomatis: pembayaran gagal atau dibatalkan tidak masuk ke catatan.',
      reasonEn: 'Automatically ignored: failed or cancelled payments are never logged.',
    };
  }

  if (PROMO_PATTERN.test(lower)) {
    return {
      status: 'ignored_promo',
      reasonId: 'Diabaikan otomatis: notifikasi promo, diskon, atau voucher bukan transaksi.',
      reasonEn: 'Automatically ignored: promotional or voucher notifications are skipped.',
    };
  }

  const app = detectSourceApp(lower, params.appId);
  if (params.allowedAppIds && !params.allowedAppIds.includes(app.id)) {
    return {
      status: 'ignored_unselected',
      reasonId: `Notifikasi dari ${app.name} dilewati karena aplikasi ini belum dicentang di daftar izin.`,
      reasonEn: `Skipped ${app.name} notification because it is not enabled in your selected apps.`,
    };
  }

  const amt = extractCurrencyAmount(rawText);
  if (!amt) {
    return {
      status: 'unrecognized',
      reasonId: 'Nominal Rupiah transaksi tidak ditemukan pada teks notifikasi tersebut.',
      reasonEn: 'No transaction Rupiah amount could be detected in this notification.',
    };
  }

  const isIncome =
    /\b(dana masuk|uang masuk|transfer masuk|berhasil masuk|kredit rekening|diterima dari|menerima transfer|credit|top[\s-]?up\s+diterima)\b/i.test(
      lower
    );
  const txType: TransactionType = isIncome ? 'income' : 'expense';

  const cats = params.categories ?? CATEGORIES;
  const matchedWallet = resolveMatchedWallet(app, params.wallets);
  if (!matchedWallet) {
    return {
      status: 'unrecognized',
      reasonId: 'Tambahkan minimal satu dompet terlebih dahulu untuk mencatat transaksi.',
      reasonEn: 'Add at least one wallet first to record transactions.',
    };
  }

  const title = extractMerchantTitle(rawText, amt.matchedToken, app, txType);
  const categoryId = inferNotificationCategory(`${lower} ${title.toLowerCase()}`, txType, cats);
  const nowISO = params.nowISO ?? getLocalNowDateTimeISO();

  const draft = normalizeParsedTransactionDraft(
    {
      type: txType,
      amount: amt.amount,
      title,
      categoryId,
      walletId: matchedWallet.id,
      dateISO: nowISO,
      note: `Dari notifikasi ${app.name}`,
      summaryText: `${title} · ${matchedWallet.shortName}`,
    },
    params.wallets,
    cats,
    nowISO,
    `notif-${Date.now()}`
  );

  if (!draft) {
    return {
      status: 'unrecognized',
      reasonId: 'Format notifikasi belum dapat dikenali sebagai transaksi.',
      reasonEn: 'Notification format could not be parsed as a transaction.',
    };
  }

  return {
    status: 'parsed',
    app,
    draft,
    walletLabel: matchedWallet.name || app.defaultWalletLabel,
  };
}
