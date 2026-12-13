import type {
  AppSettings,
  AssetCategory,
  AssetItem,
  DebtRecord,
  HomeShortcut,
  RecurringCycle,
  RecurringItem,
  SavingsGoal,
  Transaction,
  UserProfile,
  Wallet,
  WalletCardCustomization,
  WalletType,
} from '../types/finance';

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_WALLET_TYPES: readonly WalletType[] = ['bank', 'ewallet', 'cash', 'card', 'credit'];
const VALID_TX_TYPES = ['expense', 'income', 'transfer'] as const;
const VALID_CYCLES: readonly RecurringCycle[] = ['Bulanan', 'Akhir Bulan', 'Mingguan', 'Tahunan'];
const VALID_KIND_TAGS = ['rutin', 'cicilan', 'pinjaman'] as const;
const VALID_ASSET_CATEGORIES: readonly AssetCategory[] = [
  'gold',
  'investment',
  'deposit',
  'property',
  'vehicle',
  'crypto',
  'collectible',
];

const MAX_CUSTOM_IMAGE_CHARS = 350000;

export function isValidFirestoreId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && VALID_ID_RE.test(id);
}

export function sanitizeFirestoreId(raw: string | undefined, fallbackPrefix = 'item'): string {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  if (cleaned.length >= 1) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`.slice(0, 128);
}

export function clampString(raw: unknown, maxLen: number, fallback = ''): string {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  const sliced = trimmed.slice(0, maxLen);
  if (sliced.length === 0 && fallback) {
    return fallback.slice(0, maxLen);
  }
  return sliced;
}

export function toFiniteNumber(raw: unknown, fallback = 0, min?: number): number {
  const num = Number(raw);
  const safe = Number.isFinite(num) ? num : fallback;
  return typeof min === 'number' ? Math.max(min, safe) : safe;
}

export function compactPinnedBadges(
  badges: readonly (string | null | undefined)[] | undefined
): string[] {
  if (!Array.isArray(badges)) return [];
  const clean: string[] = [];
  for (const entry of badges) {
    if (typeof entry === 'string') {
      const trimmed = entry.trim().slice(0, 32);
      if (trimmed.length > 0) {
        clean.push(trimmed);
        if (clean.length >= 3) break;
      }
    }
  }
  return clean;
}

export function expandPinnedBadges(
  badges: unknown
): [string | null, string | null, string | null] {
  if (!Array.isArray(badges)) return [null, null, null];
  const valid = badges
    .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
    .slice(0, 3);
  return [valid[0] ?? null, valid[1] ?? null, valid[2] ?? null];
}

export interface SanitizedUserAccountDoc {
  ownerId: string;
  displayName: string;
  avatarInitial: string;
  longestStreak: number;
  streakDays: number;
  lastStreakDateYMD: string;
  monthlyBudget: number;
  pinnedBadges: string[];
}

export function sanitizeUserAccountDoc(params: {
  ownerId: string;
  profile: UserProfile;
  streakDays: number;
  lastStreakDateYMD: string | null;
  monthlyBudget: number;
}): SanitizedUserAccountDoc {
  const displayName = clampString(params.profile.name, 80, 'Pengguna Saku');
  const avatarInitial = clampString(
    params.profile.avatarInitial || displayName.charAt(0).toUpperCase(),
    4,
    'S'
  );
  const lastYmdRaw = typeof params.lastStreakDateYMD === 'string' ? params.lastStreakDateYMD.trim() : '';
  const lastStreakDateYMD = VALID_YMD_RE.test(lastYmdRaw) ? lastYmdRaw : '';

  return {
    ownerId: sanitizeFirestoreId(params.ownerId, 'user'),
    displayName,
    avatarInitial,
    longestStreak: Math.max(0, Math.round(toFiniteNumber(params.profile.longestStreak, 1, 0))),
    streakDays: Math.max(1, Math.round(toFiniteNumber(params.streakDays, 1, 1))),
    lastStreakDateYMD,
    monthlyBudget: Math.max(0, Math.round(toFiniteNumber(params.monthlyBudget, 0, 0))),
    pinnedBadges: compactPinnedBadges(params.profile.pinnedBadges),
  };
}

export interface SanitizedPrivateProfileDoc {
  ownerId: string;
  email: string;
  settings: Record<string, string | number | boolean>;
  categoryBudgets: Record<string, number>;
}

export function sanitizeSettingsMap(settings: AppSettings): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  const entries = Object.entries(settings as unknown as Record<string, unknown>);
  for (const [key, val] of entries) {
    if (Object.keys(out).length >= 24) break;
    if (typeof val === 'string') {
      out[key] = val.slice(0, 48);
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = val;
    } else if (typeof val === 'boolean') {
      out[key] = val;
    }
  }
  return out;
}

export function sanitizeCategoryBudgetsMap(budgets: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(budgets ?? {})) {
    if (Object.keys(out).length >= 40) break;
    const cleanKey = clampString(key, 48);
    if (!cleanKey) continue;
    out[cleanKey] = Math.max(0, Math.round(toFiniteNumber(val, 0, 0)));
  }
  return out;
}

export function sanitizePrivateProfileDoc(params: {
  ownerId: string;
  email: string;
  settings: AppSettings;
  categoryBudgets: Record<string, number>;
}): SanitizedPrivateProfileDoc {
  return {
    ownerId: sanitizeFirestoreId(params.ownerId, 'user'),
    email: clampString(params.email, 160, ''),
    settings: sanitizeSettingsMap(params.settings),
    categoryBudgets: sanitizeCategoryBudgetsMap(params.categoryBudgets),
  };
}

export interface SanitizedWalletDoc {
  ownerId: string;
  id: string;
  name: string;
  shortName: string;
  type: WalletType;
  balance: number;
  accentColor: string;
  cardGradient: string;
  textColor: 'light' | 'dark';
  emoji: string;
  monthlyIn: number;
  monthlyOut: number;
  cardNumberLast4: string;
  cardDesign: string;
  cardCustom?: Record<string, string | number | boolean>;
  creditLimit?: number;
  statementDay?: number;
  dueDay?: number;
}

function sanitizeCardCustom(raw: WalletCardCustomization | undefined): Record<string, string | number | boolean> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(clean).length >= 16) break;
    if (k === 'customImage') {
      if (typeof v === 'string' && v.length > 0 && v.length <= MAX_CUSTOM_IMAGE_CHARS) {
        clean[k] = v;
      }
      continue;
    }
    if (typeof v === 'string') {
      clean[k] = v.slice(0, 120);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      clean[k] = v;
    } else if (typeof v === 'boolean') {
      clean[k] = v;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function sanitizeWalletDoc(ownerId: string, w: Wallet): SanitizedWalletDoc {
  const walletType: WalletType = VALID_WALLET_TYPES.includes(w.type) ? w.type : 'bank';
  const docObj: SanitizedWalletDoc = {
    ownerId: sanitizeFirestoreId(ownerId, 'user'),
    id: sanitizeFirestoreId(w.id, 'wallet'),
    name: clampString(w.name, 80, 'Dompet'),
    shortName: clampString(w.shortName, 32, 'Dompet'),
    type: walletType,
    balance: Math.round(toFiniteNumber(w.balance, 0)),
    accentColor: clampString(w.accentColor, 24, '#22C55E'),
    cardGradient: clampString(
      w.cardGradient,
      300,
      'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)'
    ),
    textColor: w.textColor === 'dark' ? 'dark' : 'light',
    emoji: clampString(w.emoji, 16, 'card'),
    monthlyIn: Math.round(toFiniteNumber(w.monthlyIn, 0)),
    monthlyOut: Math.round(toFiniteNumber(w.monthlyOut, 0)),
    cardNumberLast4: clampString(w.cardNumberLast4, 8, ''),
    cardDesign: clampString(w.cardDesign, 32, ''),
  };

  const cardCustom = sanitizeCardCustom(w.cardCustom);
  if (cardCustom) {
    docObj.cardCustom = cardCustom;
  }

  if (walletType === 'credit') {
    docObj.creditLimit = Math.min(
      10_000_000_000_000,
      Math.max(0, Math.round(toFiniteNumber(w.creditLimit, 0, 0)))
    );
    docObj.statementDay = Math.min(31, Math.max(1, Math.round(toFiniteNumber(w.statementDay, 20, 1))));
    docObj.dueDay = Math.min(31, Math.max(1, Math.round(toFiniteNumber(w.dueDay, 5, 1))));
  }

  return docObj;
}

export interface SanitizedTransactionDoc {
  ownerId: string;
  id: string;
  title: string;
  amount: number;
  type: 'expense' | 'income' | 'transfer';
  categoryId: string;
  categoryLabel: string;
  categoryEmoji: string;
  walletId: string;
  walletName: string;
  walletColor: string;
  toWalletId: string;
  toWalletName: string;
  dateISO: string;
  note: string;
  includeInReport: boolean;
}

export function sanitizeTransactionDoc(ownerId: string, tx: Transaction): SanitizedTransactionDoc {
  const txType = (VALID_TX_TYPES as readonly string[]).includes(tx.type)
    ? tx.type
    : 'expense';
  const rawDate = clampString(tx.dateISO, 32);
  const dateISO = rawDate.length >= 10 ? rawDate : `${new Date().toISOString().slice(0, 19)}`;

  return {
    ownerId: sanitizeFirestoreId(ownerId, 'user'),
    id: sanitizeFirestoreId(tx.id, 'tx'),
    title: clampString(tx.title, 140, 'Transaksi'),
    amount: Math.max(1, Math.round(toFiniteNumber(tx.amount, 1, 1))),
    type: txType,
    categoryId: clampString(tx.categoryId, 48, 'food'),
    categoryLabel: clampString(tx.categoryLabel, 64, 'Makanan'),
    categoryEmoji: clampString(tx.categoryEmoji, 16, 'cash'),
    walletId: clampString(tx.walletId, 128, 'mandiri'),
    walletName: clampString(tx.walletName, 64, 'Dompet'),
    walletColor: clampString(tx.walletColor, 24, '#22C55E'),
    toWalletId: txType === 'transfer' ? clampString(tx.toWalletId, 128, '') : '',
    toWalletName: txType === 'transfer' ? clampString(tx.toWalletName, 64, '') : '',
    dateISO,
    note: clampString(tx.note, 300, ''),
    includeInReport: Boolean(tx.includeInReport),
  };
}

export interface SanitizedRecurringDoc {
  ownerId: string;
  id: string;
  title: string;
  amount: number;
  type: 'expense' | 'income';
  cycle: RecurringCycle;
  nextDueDateISO: string;
  categoryId: string;
  walletId: string;
  emoji: string;
  isActive: boolean;
  autoLog: boolean;
  cardColor: string;
  kindTag: 'rutin' | 'cicilan' | 'pinjaman';
  totalInstallments?: number;
  paidInstallments?: number;
  note: string;
  historyDates: string[];
}

export function sanitizeRecurringDoc(ownerId: string, item: RecurringItem): SanitizedRecurringDoc {
  const rawDue = clampString(item.nextDueDateISO, 16);
  const nextDueDateISO = rawDue.length >= 8 ? rawDue : new Date().toISOString().slice(0, 10);
  const cycle: RecurringCycle = VALID_CYCLES.includes(item.cycle) ? item.cycle : 'Bulanan';
  const kindTag =
    item.kindTag && (VALID_KIND_TAGS as readonly string[]).includes(item.kindTag)
      ? item.kindTag
      : 'rutin';

  const cleanHistory = Array.isArray(item.historyDates)
    ? item.historyDates
        .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
        .map((d) => d.trim().slice(0, 16))
        .slice(0, 24)
    : [];

  const docObj: SanitizedRecurringDoc = {
    ownerId: sanitizeFirestoreId(ownerId, 'user'),
    id: sanitizeFirestoreId(item.id, 'rec'),
    title: clampString(item.title, 120, 'Tagihan Rutin'),
    amount: Math.max(1, Math.round(toFiniteNumber(item.amount, 1, 1))),
    type: item.type === 'income' ? 'income' : 'expense',
    cycle,
    nextDueDateISO,
    categoryId: clampString(item.categoryId, 48, 'bills'),
    walletId: clampString(item.walletId, 128, 'mandiri'),
    emoji: clampString(item.emoji, 16, 'repeat'),
    isActive: Boolean(item.isActive),
    autoLog: Boolean(item.autoLog),
    cardColor: clampString(item.cardColor, 24, '#1D4ED8'),
    kindTag,
    note: clampString(item.note, 240, ''),
    historyDates: cleanHistory,
  };

  if (typeof item.totalInstallments === 'number' && Number.isFinite(item.totalInstallments)) {
    docObj.totalInstallments = Math.max(1, Math.round(item.totalInstallments));
  }
  if (typeof item.paidInstallments === 'number' && Number.isFinite(item.paidInstallments)) {
    docObj.paidInstallments = Math.max(0, Math.round(item.paidInstallments));
  }

  return docObj;
}

export interface SanitizedGoalDoc {
  ownerId: string;
  id: string;
  title: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  deadlineLabel: string;
  accentColor: string;
}

export function sanitizeGoalDoc(ownerId: string, goal: SavingsGoal): SanitizedGoalDoc {
  return {
    ownerId: sanitizeFirestoreId(ownerId, 'user'),
    id: sanitizeFirestoreId(goal.id, 'goal'),
    title: clampString(goal.title, 100, 'Target Tabungan'),
    emoji: clampString(goal.emoji, 16, 'target'),
    targetAmount: Math.max(1, Math.round(toFiniteNumber(goal.targetAmount, 1, 1))),
    currentAmount: Math.max(0, Math.round(toFiniteNumber(goal.currentAmount, 0, 0))),
    deadlineLabel: clampString(goal.deadlineLabel, 48, 'Des 2026'),
    accentColor: clampString(goal.accentColor, 24, '#D2FC2B'),
  };
}

export interface SanitizedDebtDoc {
  ownerId: string;
  id: string;
  person: string;
  kind: 'hutang' | 'piutang';
  amount: number;
  dueDateLabel: string;
  note: string;
  isSettled: boolean;
}

export function sanitizeDebtDoc(ownerId: string, debt: DebtRecord): SanitizedDebtDoc {
  return {
    ownerId: sanitizeFirestoreId(ownerId, 'user'),
    id: sanitizeFirestoreId(debt.id, 'debt'),
    person: clampString(debt.person, 80, 'Teman'),
    kind: debt.kind === 'piutang' ? 'piutang' : 'hutang',
    amount: Math.max(1, Math.round(toFiniteNumber(debt.amount, 1, 1))),
    dueDateLabel: clampString(debt.dueDateLabel, 48, 'Segera'),
    note: clampString(debt.note, 240, ''),
    isSettled: Boolean(debt.isSettled),
  };
}

export interface SanitizedAssetDoc {
  ownerId: string;
  id: string;
  name: string;
  category: AssetCategory;
  emoji: string;
  purchaseValue: number;
  currentValue: number;
  acquiredDateISO: string;
  quantityLabel: string;
  note: string;
}

export function sanitizeAssetDoc(ownerId: string, asset: AssetItem): SanitizedAssetDoc {
  const category: AssetCategory = VALID_ASSET_CATEGORIES.includes(asset.category)
    ? asset.category
    : 'investment';

  return {
    ownerId: sanitizeFirestoreId(ownerId, 'user'),
    id: sanitizeFirestoreId(asset.id, 'asset'),
    name: clampString(asset.name, 120, 'Aset'),
    category,
    emoji: clampString(asset.emoji, 16, 'gem'),
    purchaseValue: Math.max(0, Math.round(toFiniteNumber(asset.purchaseValue, 0, 0))),
    currentValue: Math.max(0, Math.round(toFiniteNumber(asset.currentValue, 0, 0))),
    acquiredDateISO: clampString(asset.acquiredDateISO, 16, ''),
    quantityLabel: clampString(asset.quantityLabel, 48, ''),
    note: clampString(asset.note, 240, ''),
  };
}

export interface SanitizedShortcutDoc {
  ownerId: string;
  id: string;
  label: string;
  emoji: string;
  action: string;
  isCustom: boolean;
  preset?: Record<string, string | number | boolean>;
}

export function sanitizeShortcutDoc(ownerId: string, shortcut: HomeShortcut): SanitizedShortcutDoc {
  const docObj: SanitizedShortcutDoc = {
    ownerId: sanitizeFirestoreId(ownerId, 'user'),
    id: sanitizeFirestoreId(shortcut.id, 'sc'),
    label: clampString(shortcut.label, 48, 'Pintasan'),
    emoji: clampString(shortcut.emoji, 16, 'zap'),
    action: clampString(shortcut.action, 40, 'open_income'),
    isCustom: Boolean(shortcut.isCustom),
  };

  if (shortcut.preset && typeof shortcut.preset === 'object') {
    const cleanPreset: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(shortcut.preset as unknown as Record<string, unknown>)) {
      if (Object.keys(cleanPreset).length >= 10) break;
      if (typeof v === 'string') {
        cleanPreset[k] = v.slice(0, 120);
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        cleanPreset[k] = v;
      } else if (typeof v === 'boolean') {
        cleanPreset[k] = v;
      }
    }
    if (Object.keys(cleanPreset).length > 0) {
      docObj.preset = cleanPreset;
    }
  }

  return docObj;
}
