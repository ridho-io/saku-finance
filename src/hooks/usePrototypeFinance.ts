import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { StreakCelebrationData } from '../components/shared/StreakCelebrationBanner';
import type { TopToastData } from '../components/shared/TopActionToast';
import {
  buildCleanStarterSeed,
  CATEGORIES,
  INITIAL_SETTINGS,
} from '../data/mockFinance';
import {
  syncRecurringBillNotifications,
  triggerTestBillNotification,
  type NotificationSyncResult,
} from '../services/localNotifications';
import { fetchLiveMarketRates } from '../services/marketRates';
import { saveStoredSecurityPin } from '../services/biometricAuth';
import {
  buildSyncIndexFromState,
  createEmptyCloudSyncIndex,
  hydrateOrSeedUserCloudData,
  inspectUserCloudAccount,
  resetUserCloudAccount,
  seedUserCloudAccount,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeAuthState,
  subscribeUserCloudState,
  syncLocalChangesToCloud,
  type CloudFinanceSnapshot,
  type CloudSyncIndex,
  type LocalSeedPayload,
} from '../services/firebaseSync';
import {
  buildDemoFinanceDataset,
  hasMeaningfulFinanceData,
  mergeFinancePayloads,
  resolveCloudLoginOutcome,
  resolveGuestToCloudBindPlan,
  type AccountBindConflictState,
  type BindConflictResolution,
} from '../utils/accountBinding';
import { sanitizePrivateProfileDoc } from '../utils/firestoreValidation';
import { parseTransactionsCsv } from '../utils/dataTransfer';
import type { SetupWizardCommitResult } from '../utils/setupWizard';
import type {
  AppSettings,
  AssetCategory,
  AssetItem,
  DebtRecord,
  HomeShortcut,
  HomeShortcutAction,
  MoreSection,
  NavTab,
  RecurringCycle,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
  UserProfile,
  Wallet,
} from '../types/finance';
import {
  getLocalCurrentMonthKey,
  getLocalNowDateTimeISO,
  getLocalTodayDateKey,
  getRemainingDaysInMonth,
} from '../utils/datePicker';
import {
  computeCategoryBudgets,
  computeDebtSummary,
  computeStreakProfile,
} from '../utils/financeModules';
import {
  computeMonthlySummary,
  setActiveDisplayPreferences,
} from '../utils/formatters';
import { syncGlobalHapticsEnabled, triggerHaptic } from '../utils/haptics';
import { advanceDateByRecurringCycle } from '../utils/loanCalculator';
import { applyUiCustomizationToDocument } from '../utils/preferences';
import { type ScheduledBillReminder } from '../utils/recurringReminders';
import {
  createCustomShortcut,
  removeShortcutById,
  type CustomShortcutInput,
} from '../utils/shortcuts';
import {
  buildDebtRecordsFromSplit,
  type SplitBillCommitPayload,
} from '../utils/splitBill';
import {
  recordDailyTransactionStreak,
  type DailyStreakState,
} from '../utils/streakTracker';
import {
  applyTransactionCreate,
  applyTransactionEdit,
  removeTransactionRecord,
  restoreDeletedTransaction,
} from '../utils/transactionOps';
import {
  applyWalletUpdate,
  createWalletRecord,
  removeWalletAndSyncTransactions,
  type WalletFormInput,
} from '../utils/walletDeck';

export type { CustomShortcutInput, SplitBillCommitPayload, WalletFormInput };
export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';
export type AuthIntent = 'login' | 'bind';
export type PostLoginDecision = 'force-setup' | 'ask-setup' | null;

const SETTINGS_STORAGE_KEY = 'saku_app_settings_v1';
const GUEST_MODE_KEY = 'saku_guest_mode_v1';
const GUEST_DATA_KEY = 'saku_guest_finance_v1';
const DEMO_MODE_KEY = 'saku_demo_mode_v1';
const REAL_STASH_KEY = 'saku_real_stash_v1';
const CLOUD_CACHE_KEY_PREFIX = 'saku_cloud_cache_v1_';
const AUTH_INTENT_SESSION_KEY = 'saku_auth_intent_v1';
const EMPTY_PROMPTED_UIDS_SESSION_KEY = 'saku_empty_prompted_uids_v1';
const LEGACY_FINANCE_STORAGE_KEYS = [
  'saku_streak_state_v1',
  'saku_wallets_v1',
  'saku_transactions_v1',
  'saku_shortcuts_v1',
  'saku_monthly_budget_v1',
  'saku_category_budgets_v1',
  'saku_recurring_v1',
  'saku_goals_v1',
  'saku_debts_v1',
  'saku_assets_v1',
  'saku_profile_v1',
  'saku_selected_wallet_v1',
];

function clearLegacyFinanceStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    for (const key of LEGACY_FINANCE_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

function formatCloudResolveError(
  err: unknown,
  language: AppSettings['language'],
  isBind = false
): string {
  let detail = err instanceof Error ? err.message : String(err ?? '');
  const errCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  if (detail.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(detail) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        detail = parsed.error.trim();
      }
    } catch {
      // keep raw message
    }
  }

  const combined = `${errCode} ${detail}`.trim();
  const isEn = language === 'English';

  if (/referer|http-blocked|api[_-]?key/i.test(combined)) {
    return isEn
      ? 'Firebase API Key is blocked for this domain. Allow your Vercel domain in Google Cloud Console API Key HTTP referrers.'
      : 'Akses API Key Firebase diblokir untuk domain ini. Tambahkan domain Vercel-mu di HTTP Referrers API Key pada Google Cloud Console.';
  }

  if (/permission[_-]?denied|missing or insufficient permissions|email_verified/i.test(combined)) {
    return isEn
      ? 'Firestore permission denied. Make sure this domain is listed in Firebase Authorized Domains and your Google account is verified.'
      : 'Izin akses Firestore ditolak (permission-denied). Pastikan domain terdaftar di Firebase Authorized Domains dan akun Google terverifikasi.';
  }

  if (/offline|unavailable|failed to get document|network|timeout|deadline-exceeded/i.test(combined)) {
    return isEn
      ? 'Could not reach Firestore (network/offline). Check your internet connection and tap Try Again.'
      : 'Koneksi ke Firestore terganggu atau offline. Periksa jaringan internetmu lalu ketuk Coba Lagi.';
  }

  const sanitizedSnippet = detail
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
    .slice(0, 90)
    .trim();

  if (isBind) {
    return isEn
      ? `Failed to sync your local data to Google${sanitizedSnippet ? ` (${sanitizedSnippet})` : ''}. Please try again.`
      : `Gagal menautkan data lokal ke akun Google${sanitizedSnippet ? ` (${sanitizedSnippet})` : ''}. Silakan coba lagi.`;
  }

  return isEn
    ? `Could not load your Saku cloud data${sanitizedSnippet ? ` (${sanitizedSnippet})` : ''}. Please try again.`
    : `Gagal memeriksa data akun Saku di cloud${sanitizedSnippet ? ` (${sanitizedSnippet})` : ''}. Silakan coba lagi.`;
}

function readStorageFlag(key: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeStorageFlag(key: string, enabled: boolean) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (enabled) {
      window.localStorage.setItem(key, '1');
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

function removeStorageItem(key: string) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

function readSessionAuthIntent(): AuthIntent | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const val = window.sessionStorage.getItem(AUTH_INTENT_SESSION_KEY);
    return val === 'login' || val === 'bind' ? val : null;
  } catch {
    return null;
  }
}

function writeSessionAuthIntent(intent: AuthIntent | null) {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    if (intent) {
      window.sessionStorage.setItem(AUTH_INTENT_SESSION_KEY, intent);
    } else {
      window.sessionStorage.removeItem(AUTH_INTENT_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

function hasDismissedEmptyPromptForUid(uid: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return false;
    const raw = window.sessionStorage.getItem(EMPTY_PROMPTED_UIDS_SESSION_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(uid);
  } catch {
    return false;
  }
}

function markEmptyPromptForUid(uid: string) {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    const raw = window.sessionStorage.getItem(EMPTY_PROMPTED_UIDS_SESSION_KEY);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    const next = Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
    if (!next.includes(uid)) next.push(uid);
    window.sessionStorage.setItem(EMPTY_PROMPTED_UIDS_SESSION_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function clearEmptyPromptSessionHistory() {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(EMPTY_PROMPTED_UIDS_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

function loadStoredPayload(key: string): LocalSeedPayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalSeedPayload>;
    if (!parsed || !Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
      return null;
    }
    const base = buildCleanStarterSeed();
    return {
      profile: { ...base.profile, ...(parsed.profile ?? {}) },
      streakState: { ...base.streakState, ...(parsed.streakState ?? {}) },
      monthlyBudget: typeof parsed.monthlyBudget === 'number' ? parsed.monthlyBudget : 0,
      settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
      categoryBudgets:
        parsed.categoryBudgets && typeof parsed.categoryBudgets === 'object'
          ? { ...DEFAULT_CATEGORY_BUDGETS, ...parsed.categoryBudgets }
          : { ...DEFAULT_CATEGORY_BUDGETS },
      wallets: parsed.wallets.length > 0 ? parsed.wallets : base.wallets,
      transactions: parsed.transactions,
      recurringItems: Array.isArray(parsed.recurringItems) ? parsed.recurringItems : [],
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
      shortcuts:
        Array.isArray(parsed.shortcuts) && parsed.shortcuts.length > 0
          ? parsed.shortcuts
          : base.shortcuts,
    };
  } catch {
    return null;
  }
}

function loadPersistedObject<T extends object>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    return { ...fallback, ...(parsed as Partial<T>) };
  } catch {
    return fallback;
  }
}

function loadPersistedSettings(): AppSettings {
  const merged = loadPersistedObject<AppSettings>(SETTINGS_STORAGE_KEY, INITIAL_SETTINGS);
  if ((merged.theme as string) === 'glass') {
    merged.theme = INITIAL_SETTINGS.theme;
  }
  return merged;
}

function persistStorageValue(key: string, value: unknown) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function saveCloudCache(uid: string, payload: LocalSeedPayload) {
  if (!uid) return;
  persistStorageValue(`${CLOUD_CACHE_KEY_PREFIX}${uid}`, payload);
}

function clearCloudCacheForUid(uid?: string | null) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (uid) {
      window.localStorage.removeItem(`${CLOUD_CACHE_KEY_PREFIX}${uid}`);
      return;
    }
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(CLOUD_CACHE_KEY_PREFIX)) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

export interface NewTransactionInput {
  type: TransactionType;
  amount: number;
  title: string;
  categoryId: string;
  walletId: string;
  toWalletId?: string;
  dateISO?: string;
  note?: string;
  includeInReport?: boolean;
}

export interface NewRecurringInput {
  title: string;
  amount: number;
  type: 'expense' | 'income';
  cycle: RecurringCycle;
  nextDueDateISO: string;
  categoryId: string;
  walletId: string;
  emoji: string;
  autoLog?: boolean;
  cardColor?: string;
  kindTag?: 'rutin' | 'cicilan' | 'pinjaman';
  totalInstallments?: number;
  note?: string;
}

export interface NewGoalInput {
  title: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  deadlineLabel: string;
  accentColor: string;
}

export interface NewDebtInput {
  person: string;
  kind: 'hutang' | 'piutang';
  amount: number;
  dueDateLabel: string;
  note?: string;
}

export interface NewAssetInput {
  name: string;
  category: AssetCategory;
  emoji: string;
  purchaseValue: number;
  currentValue: number;
  acquiredDateISO?: string;
  quantityLabel?: string;
  note?: string;
}

const DEFAULT_CATEGORY_BUDGETS: Record<string, number> = CATEGORIES.reduce<Record<string, number>>(
  (acc, cat) => {
    if (cat.type === 'expense' && cat.budgetLimit) {
      acc[cat.id] = cat.budgetLimit;
    }
    return acc;
  },
  {}
);

type UndoSnapshot =
  | { kind: 'create'; txId: string; prevStreakState: DailyStreakState }
  | { kind: 'delete'; deletedTx: Transaction; deletedIndex: number };

export function usePrototypeFinance() {
  const [bootState] = useState(() => {
    const clean = buildCleanStarterSeed();
    const persistedSettings = loadPersistedSettings();
    const guestEnabled = readStorageFlag(GUEST_MODE_KEY);
    const demoEnabled = readStorageFlag(DEMO_MODE_KEY);
    const authIntent = readSessionAuthIntent();
    const canInstantGuest = guestEnabled && !authIntent;

    let payload: LocalSeedPayload = {
      ...clean,
      settings: persistedSettings,
      categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
    };

    if (canInstantGuest) {
      if (demoEnabled) {
        payload = buildDemoFinanceDataset(persistedSettings, DEFAULT_CATEGORY_BUDGETS);
      } else {
        payload = loadStoredPayload(GUEST_DATA_KEY) ?? payload;
      }
    }

    return {
      payload,
      guestEnabled,
      demoEnabled,
      canInstantGuest,
      lockedInitially:
        canInstantGuest && !demoEnabled && Boolean(payload.settings.appLockEnabled),
    };
  });

  const [wallets, setWallets] = useState<Wallet[]>(() => bootState.payload.wallets);
  const [transactions, setTransactions] = useState<Transaction[]>(
    () => bootState.payload.transactions
  );
  const [shortcuts, setShortcuts] = useState<HomeShortcut[]>(() => bootState.payload.shortcuts);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(
    () => bootState.payload.monthlyBudget
  );
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>(
    () => ({ ...DEFAULT_CATEGORY_BUDGETS, ...bootState.payload.categoryBudgets })
  );
  const [recurringItems, setRecurringItems] = useState<RecurringItem[]>(
    () => bootState.payload.recurringItems
  );
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(
    () => bootState.payload.savingsGoals
  );
  const [debts, setDebts] = useState<DebtRecord[]>(() => bootState.payload.debts);
  const [assets, setAssets] = useState<AssetItem[]>(() => bootState.payload.assets);
  const [profile, setProfile] = useState<UserProfile>(() => bootState.payload.profile);
  const [settings, setSettings] = useState<AppSettings>(() => bootState.payload.settings);
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => bootState.lockedInitially);
  const [notificationSync, setNotificationSync] = useState<NotificationSyncResult | null>(null);
  const [marketRatesRefreshKey, setMarketRatesRefreshKey] = useState<number>(0);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [moreSection, setMoreSection] = useState<MoreSection>('hub');
  const [selectedWalletId, setSelectedWalletId] = useState<string>(
    () => bootState.payload.wallets[0]?.id ?? 'dompet-utama'
  );
  const [isBalanceHidden, setIsBalanceHidden] = useState<boolean>(false);
  const showTicker = settings.showTicker;
  const [streakState, setStreakState] = useState<DailyStreakState>(
    () => bootState.payload.streakState
  );
  const streakDays = streakState.streakDays;

  // Synchronize display currency/language/haptics synchronously so first render is accurate
  setActiveDisplayPreferences({
    currency: settings.currency,
    language: settings.language,
  });
  syncGlobalHapticsEnabled(settings.hapticsEnabled !== false);

  const [authReady, setAuthReady] = useState<boolean>(() => bootState.canInstantGuest);
  const [isResolvingCloudAuth, setIsResolvingCloudAuth] = useState<boolean>(false);
  const [cloudResolveError, setCloudResolveError] = useState<string | null>(null);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => bootState.guestEnabled);
  const [demoModeEnabled, setDemoModeEnabled] = useState<boolean>(() => bootState.demoEnabled);
  const [pendingBindConflict, setPendingBindConflict] =
    useState<AccountBindConflictState | null>(null);
  const [postLoginDecision, setPostLoginDecision] = useState<PostLoginDecision>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('local');
  const [isAuthBusy, setIsAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [topToast, setTopToast] = useState<TopToastData | null>(null);
  const [streakNotice, setStreakNotice] = useState<StreakCelebrationData | null>(null);
  const undoSnapshotRef = useRef<UndoSnapshot | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const streakTimerRef = useRef<number | null>(null);
  const syncIndexRef = useRef<CloudSyncIndex>(createEmptyCloudSyncIndex());
  const hydratedUidRef = useRef<string | null>(null);
  const cloudVerifiedUidRef = useRef<string | null>(null);
  const pendingSyncAfterCacheWarmupRef = useRef<boolean>(false);
  const sessionLockCheckedRef = useRef<boolean>(bootState.canInstantGuest);
  const pendingAuthIntentRef = useRef<AuthIntent | null>(readSessionAuthIntent());
  const retryCloudResolutionRef = useRef<(() => void) | null>(null);
  const demoModeRef = useRef<boolean>(demoModeEnabled);
  demoModeRef.current = demoModeEnabled;
  const pendingBindRef = useRef<AccountBindConflictState | null>(pendingBindConflict);
  pendingBindRef.current = pendingBindConflict;
  const isGuestModeRef = useRef<boolean>(isGuestMode);
  isGuestModeRef.current = isGuestMode;
  const unsubCloudRef = useRef<(() => void) | null>(null);
  const latestCloudPayloadRef = useRef<LocalSeedPayload>({
    profile,
    streakState,
    monthlyBudget,
    settings,
    categoryBudgets,
    wallets,
    transactions,
    recurringItems,
    savingsGoals,
    debts,
    assets,
    shortcuts,
  });
  latestCloudPayloadRef.current = {
    profile,
    streakState,
    monthlyBudget,
    settings,
    categoryBudgets,
    wallets,
    transactions,
    recurringItems,
    savingsGoals,
    debts,
    assets,
    shortcuts,
  };

  useEffect(() => {
    applyUiCustomizationToDocument(settings);
    setActiveDisplayPreferences({
      currency: settings.currency,
      language: settings.language,
    });
    syncGlobalHapticsEnabled(settings.hapticsEnabled !== false);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = settings.language === 'English' ? 'en' : 'id';
    }
  }, [
    settings.accentColor,
    settings.cornerRadius,
    settings.glassStyle,
    settings.uiPrefs,
    settings.navbarStyle,
    settings.currency,
    settings.language,
    settings.hapticsEnabled,
  ]);

  useEffect(() => {
    persistStorageValue(SETTINGS_STORAGE_KEY, settings);
  }, [settings]);

  useEffect(() => {
    if (!cloudUser && !isGuestMode) return;
    let active = true;
    syncRecurringBillNotifications(recurringItems, wallets, settings.remindersEnabled).then(
      (res) => {
        if (active) setNotificationSync(res);
      }
    );
    return () => {
      active = false;
    };
  }, [cloudUser, isGuestMode, recurringItems, wallets, settings.remindersEnabled]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (streakTimerRef.current) window.clearTimeout(streakTimerRef.current);
    };
  }, []);

  const applyPayloadToState = (payload: LocalSeedPayload, preserveSettings = false) => {
    setProfile(payload.profile);
    setStreakState(payload.streakState);
    setMonthlyBudget(payload.monthlyBudget);
    if (!preserveSettings) {
      const mergedSettings: AppSettings = {
        ...INITIAL_SETTINGS,
        ...payload.settings,
        theme:
          (payload.settings.theme as string) === 'glass'
            ? INITIAL_SETTINGS.theme
            : (payload.settings.theme ?? INITIAL_SETTINGS.theme),
      };
      setSettings(mergedSettings);
    }
    setCategoryBudgets({ ...DEFAULT_CATEGORY_BUDGETS, ...payload.categoryBudgets });
    setWallets(payload.wallets);
    setSelectedWalletId((prev) =>
      payload.wallets.some((w) => w.id === prev)
        ? prev
        : (payload.wallets[0]?.id ?? 'dompet-utama')
    );
    setTransactions(payload.transactions);
    setRecurringItems(payload.recurringItems);
    setSavingsGoals(payload.savingsGoals);
    setDebts(payload.debts);
    setAssets(payload.assets);
    setShortcuts(payload.shortcuts);
  };

  const attachCloudLiveSubscription = (uid: string, activeFlag: () => boolean) => {
    if (unsubCloudRef.current) {
      unsubCloudRef.current();
      unsubCloudRef.current = null;
    }
    unsubCloudRef.current = subscribeUserCloudState(uid, {
      onAccountUpdate: (acc) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.userAccountJson = acc.json;
        setProfile((prev) => ({
          ...prev,
          name: acc.displayName,
          avatarInitial: acc.avatarInitial,
          longestStreak: acc.longestStreak,
          pinnedBadges: acc.pinnedBadges,
        }));
        setStreakState({
          streakDays: acc.streakDays,
          lastStreakDateYMD: acc.lastStreakDateYMD,
        });
        setMonthlyBudget(acc.monthlyBudget);
      },
      onPrivateProfileUpdate: (priv) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        const nextSettings: AppSettings = {
          ...INITIAL_SETTINGS,
          ...priv.settings,
          theme:
            (priv.settings.theme as string) === 'glass'
              ? INITIAL_SETTINGS.theme
              : (priv.settings.theme ?? INITIAL_SETTINGS.theme),
        };
        const nextBudgets = {
          ...DEFAULT_CATEGORY_BUDGETS,
          ...priv.categoryBudgets,
        };
        syncIndexRef.current.privateProfileJson = JSON.stringify(
          sanitizePrivateProfileDoc({
            ownerId: uid,
            email: priv.email,
            settings: nextSettings,
            categoryBudgets: nextBudgets,
          })
        );
        setProfile((prev) => ({ ...prev, email: priv.email || prev.email }));
        setSettings(nextSettings);
        setCategoryBudgets(nextBudgets);
      },
      onWalletsUpdate: (items, map) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.wallets = map;
        if (items.length > 0) setWallets(items);
      },
      onTransactionsUpdate: (items, map) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.transactions = map;
        setTransactions(items);
      },
      onRecurringUpdate: (items, map) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.recurring = map;
        setRecurringItems(items);
      },
      onGoalsUpdate: (items, map) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.goals = map;
        setSavingsGoals(items);
      },
      onDebtsUpdate: (items, map) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.debts = map;
        setDebts(items);
      },
      onAssetsUpdate: (items, map) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.assets = map;
        setAssets(items);
      },
      onShortcutsUpdate: (items, map) => {
        if (!activeFlag() || demoModeRef.current || pendingBindRef.current) return;
        syncIndexRef.current.shortcuts = map;
        if (items.length > 0) setShortcuts(items);
      },
    });
  };

  // Firebase Auth & Guest Local Mode hydration + Account Binding
  useEffect(() => {
    let active = true;
    const isActive = () => active;

    const unsubAuth = subscribeAuthState((user) => {
      if (!active) return;
      if (unsubCloudRef.current) {
        unsubCloudRef.current();
        unsubCloudRef.current = null;
      }

      if (!user) {
        const hadCloudSession = hydratedUidRef.current !== null || cloudVerifiedUidRef.current !== null;
        hydratedUidRef.current = null;
        cloudVerifiedUidRef.current = null;
        pendingSyncAfterCacheWarmupRef.current = false;
        if (hadCloudSession) {
          sessionLockCheckedRef.current = false;
        }
        retryCloudResolutionRef.current = null;
        syncIndexRef.current = createEmptyCloudSyncIndex();
        clearLegacyFinanceStorage();
        setCloudUser(null);
        setIsResolvingCloudAuth(false);
        setCloudResolveError(null);
        setCloudSyncStatus('local');
        setPendingBindConflict(null);
        setPostLoginDecision(null);

        const guestEnabled = readStorageFlag(GUEST_MODE_KEY);
        const demoEnabled = readStorageFlag(DEMO_MODE_KEY);
        setIsGuestMode(guestEnabled);
        setDemoModeEnabled(demoEnabled);

        if (guestEnabled) {
          if (demoEnabled) {
            const demoPayload = buildDemoFinanceDataset(
              loadPersistedSettings(),
              DEFAULT_CATEGORY_BUDGETS
            );
            applyPayloadToState(demoPayload);
          } else {
            const savedGuest = loadStoredPayload(GUEST_DATA_KEY);
            const fallbackSeed: LocalSeedPayload = {
              ...buildCleanStarterSeed(),
              settings: loadPersistedSettings(),
              categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
            };
            const target = savedGuest ?? fallbackSeed;
            applyPayloadToState(target);
            if (!sessionLockCheckedRef.current) {
              sessionLockCheckedRef.current = true;
              setIsAppLocked(Boolean(target.settings.appLockEnabled));
            }
          }
        } else {
          const resetSeed: LocalSeedPayload = {
            ...buildCleanStarterSeed(),
            settings: loadPersistedSettings(),
            categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
          };
          applyPayloadToState(resetSeed);
          setIsAppLocked(false);
          setActiveTab('home');
          setMoreSection('hub');
        }

        setAuthReady(true);
        return;
      }

      const activeIntent: AuthIntent =
        pendingAuthIntentRef.current ?? readSessionAuthIntent() ?? 'login';
      pendingAuthIntentRef.current = null;
      writeSessionAuthIntent(null);

      const resolveSignedInUser = () => {
        if (!active) return;
        cloudVerifiedUidRef.current = null;
        pendingSyncAfterCacheWarmupRef.current = false;
        setCloudUser(user);
        setAuthError(null);
        setCloudResolveError(null);
        setCloudSyncStatus('syncing');
        setAuthReady(true);

        const wasGuestBeforeSignIn = readStorageFlag(GUEST_MODE_KEY);
        const isBindFlow = activeIntent === 'bind';
        const guestSnapshot = isBindFlow
          ? demoModeRef.current
            ? (loadStoredPayload(REAL_STASH_KEY) ?? loadStoredPayload(GUEST_DATA_KEY))
            : ((wasGuestBeforeSignIn ? latestCloudPayloadRef.current : null) ??
              loadStoredPayload(GUEST_DATA_KEY))
          : null;

        const cleanStarterSeed: LocalSeedPayload = {
          ...buildCleanStarterSeed({
            name: user.displayName,
            email: user.email,
          }),
          settings: loadPersistedSettings(),
          categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
        };

        const finishCloudHydration = (
          snapshot: CloudFinanceSnapshot,
          syncIndex: CloudSyncIndex,
          options?: { clearGuestData?: boolean; fromCache?: boolean }
        ) => {
          if (!active) return;
          const isFromCache = Boolean(options?.fromCache);
          syncIndexRef.current = syncIndex;
          hydratedUidRef.current = user.uid;
          if (!isFromCache) {
            cloudVerifiedUidRef.current = user.uid;
          }

          if (demoModeRef.current) {
            writeStorageFlag(DEMO_MODE_KEY, false);
            setDemoModeEnabled(false);
          }

          const mergedSettings: AppSettings = {
            ...INITIAL_SETTINGS,
            ...snapshot.settings,
            theme:
              (snapshot.settings.theme as string) === 'glass'
                ? INITIAL_SETTINGS.theme
                : (snapshot.settings.theme ?? INITIAL_SETTINGS.theme),
          };
          const mergedBudgets = {
            ...DEFAULT_CATEGORY_BUDGETS,
            ...snapshot.categoryBudgets,
          };

          const hydratedPayload: LocalSeedPayload = {
            profile: snapshot.profile,
            streakState: snapshot.streakState,
            monthlyBudget: snapshot.monthlyBudget,
            settings: mergedSettings,
            categoryBudgets: mergedBudgets,
            wallets: snapshot.wallets,
            transactions: snapshot.transactions,
            recurringItems: snapshot.recurringItems,
            savingsGoals: snapshot.savingsGoals,
            debts: snapshot.debts,
            assets: snapshot.assets,
            shortcuts: snapshot.shortcuts,
          };

          syncIndexRef.current.privateProfileJson = JSON.stringify(
            sanitizePrivateProfileDoc({
              ownerId: user.uid,
              email: snapshot.profile.email,
              settings: mergedSettings,
              categoryBudgets: mergedBudgets,
            })
          );

          applyPayloadToState(hydratedPayload);

          if (!sessionLockCheckedRef.current) {
            sessionLockCheckedRef.current = true;
            setIsAppLocked(Boolean(mergedSettings.appLockEnabled));
          }

          writeStorageFlag(GUEST_MODE_KEY, false);
          setIsGuestMode(false);
          if (options?.clearGuestData) {
            removeStorageItem(GUEST_DATA_KEY);
            removeStorageItem(REAL_STASH_KEY);
          }
          setCloudResolveError(null);
          setIsResolvingCloudAuth(false);
          if (!isFromCache) {
            saveCloudCache(user.uid, hydratedPayload);
            setCloudSyncStatus('synced');
            attachCloudLiveSubscription(user.uid, isActive);
          } else {
            setCloudSyncStatus('syncing');
          }
        };

        const prepareGuestSeedForAccount = (guest: LocalSeedPayload): LocalSeedPayload => {
          const resolvedName =
            guest.profile.name && guest.profile.name !== 'Pengguna Saku'
              ? guest.profile.name
              : (user.displayName ?? '').trim() || 'Pengguna Saku';
          return {
            ...guest,
            profile: {
              ...guest.profile,
              name: resolvedName,
              email: user.email || guest.profile.email,
              avatarInitial: resolvedName.charAt(0).toUpperCase() || 'S',
            },
          };
        };

        const runPureLoginFlow = () => {
          const cachedCloud = !demoModeRef.current
            ? loadStoredPayload(`${CLOUD_CACHE_KEY_PREFIX}${user.uid}`)
            : null;
          const hasWarmCache = Boolean(cachedCloud);

          if (cachedCloud) {
            finishCloudHydration(
              cachedCloud,
              buildSyncIndexFromState(user.uid, cachedCloud),
              { clearGuestData: false, fromCache: true }
            );
          } else {
            setIsResolvingCloudAuth(true);
          }

          void inspectUserCloudAccount(user, cleanStarterSeed)
            .then(async (inspected) => {
              if (!active) return;

              if (!inspected.exists || !inspected.snapshot || !inspected.syncIndex) {
                const seeded = await seedUserCloudAccount(user, cleanStarterSeed);
                if (!active) return;
                finishCloudHydration(seeded.snapshot, seeded.syncIndex, {
                  clearGuestData: false,
                });
                setPostLoginDecision('force-setup');
                return;
              }

              const cloudPayload: LocalSeedPayload = {
                ...cleanStarterSeed,
                ...inspected.snapshot,
                settings: { ...cleanStarterSeed.settings, ...inspected.snapshot.settings },
                categoryBudgets: {
                  ...cleanStarterSeed.categoryBudgets,
                  ...inspected.snapshot.categoryBudgets,
                },
              };
              const hasCloudData = hasMeaningfulFinanceData(cloudPayload);
              const outcome = resolveCloudLoginOutcome({ exists: true, hasCloudData });

              if (hasWarmCache && pendingSyncAfterCacheWarmupRef.current) {
                pendingSyncAfterCacheWarmupRef.current = false;
                cloudVerifiedUidRef.current = user.uid;
                syncIndexRef.current = inspected.syncIndex;
                attachCloudLiveSubscription(user.uid, isActive);
                const nextIdx = await syncLocalChangesToCloud(
                  user.uid,
                  latestCloudPayloadRef.current,
                  inspected.syncIndex
                );
                if (!active) return;
                syncIndexRef.current = nextIdx;
                saveCloudCache(user.uid, latestCloudPayloadRef.current);
                setCloudSyncStatus('synced');
              } else {
                finishCloudHydration(inspected.snapshot, inspected.syncIndex, {
                  clearGuestData: false,
                });
              }

              if (outcome === 'go-home') {
                setPostLoginDecision(null);
                return;
              }

              if (outcome === 'ask-setup' && !hasDismissedEmptyPromptForUid(user.uid)) {
                setPostLoginDecision('ask-setup');
              } else {
                setPostLoginDecision(null);
              }
            })
            .catch((err) => {
              console.error('Firebase login inspection failed:', err);
              if (active) {
                setIsResolvingCloudAuth(false);
                setCloudSyncStatus('error');
                if (!hasWarmCache) {
                  setCloudResolveError(
                    formatCloudResolveError(
                      err,
                      latestCloudPayloadRef.current.settings.language,
                      false
                    )
                  );
                }
              }
            });
        };

        if (isBindFlow && guestSnapshot) {
          setIsResolvingCloudAuth(true);
        }

        if (!isBindFlow || !guestSnapshot) {
          runPureLoginFlow();
          return;
        }

        const hasGuestData = hasMeaningfulFinanceData(guestSnapshot);

        void inspectUserCloudAccount(user, cleanStarterSeed)
          .then(async (inspected) => {
            if (!active) return;

            if (!inspected.exists || !inspected.snapshot || !inspected.syncIndex) {
              const preparedGuest = prepareGuestSeedForAccount(guestSnapshot);
              const seeded = await seedUserCloudAccount(user, preparedGuest);
              if (!active) return;
              finishCloudHydration(seeded.snapshot, seeded.syncIndex, { clearGuestData: true });
              if (hasGuestData) {
                setPostLoginDecision(null);
                showNoticeToast(
                  settings.language === 'English'
                    ? 'Local data bound to your Google account!'
                    : 'Data lokal berhasil di-bind ke akun Google-mu!'
                );
              } else {
                setPostLoginDecision('force-setup');
              }
              return;
            }

            const cloudPayload: LocalSeedPayload = {
              ...cleanStarterSeed,
              ...inspected.snapshot,
              settings: { ...cleanStarterSeed.settings, ...inspected.snapshot.settings },
              categoryBudgets: {
                ...cleanStarterSeed.categoryBudgets,
                ...inspected.snapshot.categoryBudgets,
              },
            };
            const hasCloudData = hasMeaningfulFinanceData(cloudPayload);
            const bindPlan = resolveGuestToCloudBindPlan(hasGuestData, hasCloudData, true);

            if (bindPlan === 'use-cloud') {
              finishCloudHydration(inspected.snapshot, inspected.syncIndex, {
                clearGuestData: true,
              });
              setPostLoginDecision(null);
              showNoticeToast(
                settings.language === 'English'
                  ? 'Connected to Google account · Cloud data loaded'
                  : 'Terhubung ke akun Google · Data akun dimuat'
              );
              return;
            }

            if (bindPlan === 'upload-guest') {
              const preparedGuest = prepareGuestSeedForAccount(guestSnapshot);
              const replaced = await resetUserCloudAccount(user.uid, preparedGuest);
              if (!active) return;
              finishCloudHydration(replaced.snapshot, replaced.syncIndex, {
                clearGuestData: true,
              });
              setPostLoginDecision(null);
              showNoticeToast(
                settings.language === 'English'
                  ? 'Local data bound to your Google account!'
                  : 'Data lokal berhasil dipindahkan ke akun Google-mu!'
              );
              return;
            }

            if (bindPlan === 'prompt-conflict') {
              setPendingBindConflict({
                uid: user.uid,
                email: user.email || cloudPayload.profile.email || 'Google Account',
                displayName: user.displayName || cloudPayload.profile.name,
                photoURL: user.photoURL ?? null,
                hasCloudData,
                guestPayload: guestSnapshot,
                cloudPayload,
              });
              setPostLoginDecision(null);
              setIsResolvingCloudAuth(false);
              setCloudResolveError(null);
              setCloudSyncStatus('synced');
              return;
            }

            finishCloudHydration(inspected.snapshot, inspected.syncIndex, {
              clearGuestData: true,
            });
            if (!hasDismissedEmptyPromptForUid(user.uid)) {
              setPostLoginDecision('ask-setup');
            } else {
              setPostLoginDecision(null);
            }
          })
          .catch((err) => {
            console.error('Firebase guest bind failed:', err);
            if (active) {
              setIsResolvingCloudAuth(false);
              setCloudSyncStatus('error');
              setCloudResolveError(
                formatCloudResolveError(
                  err,
                  latestCloudPayloadRef.current.settings.language,
                  true
                )
              );
            }
          });
      };

      retryCloudResolutionRef.current = resolveSignedInUser;
      resolveSignedInUser();
    });

    return () => {
      active = false;
      unsubAuth();
      if (unsubCloudRef.current) {
        unsubCloudRef.current();
        unsubCloudRef.current = null;
      }
    };
  }, []);

  // Persist guest changes locally when in Guest Mode (paused during Demo Mode)
  useEffect(() => {
    if (!authReady || cloudUser || !isGuestMode || demoModeEnabled) return;
    const timer = window.setTimeout(() => {
      persistStorageValue(GUEST_DATA_KEY, latestCloudPayloadRef.current);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [
    authReady,
    cloudUser,
    isGuestMode,
    demoModeEnabled,
    wallets,
    transactions,
    shortcuts,
    monthlyBudget,
    categoryBudgets,
    recurringItems,
    savingsGoals,
    debts,
    assets,
    profile,
    settings,
    streakState,
  ]);

  // Debounced cloud diff sync when signed in (paused during Demo Mode or pending bind prompt)
  useEffect(() => {
    if (
      !cloudUser ||
      hydratedUidRef.current !== cloudUser.uid ||
      demoModeEnabled ||
      pendingBindConflict
    ) {
      return;
    }
    if (cloudVerifiedUidRef.current !== cloudUser.uid) {
      pendingSyncAfterCacheWarmupRef.current = true;
      return;
    }
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      setCloudSyncStatus('syncing');
      const snapshotPayload = latestCloudPayloadRef.current;
      void syncLocalChangesToCloud(uid, snapshotPayload, syncIndexRef.current)
        .then((nextIdx) => {
          syncIndexRef.current = nextIdx;
          saveCloudCache(uid, snapshotPayload);
          setCloudSyncStatus('synced');
        })
        .catch((err) => {
          console.error('Firebase background sync failed:', err);
          setCloudSyncStatus('error');
        });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    cloudUser,
    demoModeEnabled,
    pendingBindConflict,
    wallets,
    transactions,
    shortcuts,
    monthlyBudget,
    categoryBudgets,
    recurringItems,
    savingsGoals,
    debts,
    assets,
    profile,
    settings,
    streakState,
  ]);

  const activeMonthKey = getLocalCurrentMonthKey();

  const summary = useMemo(
    () =>
      computeMonthlySummary(
        wallets,
        transactions,
        monthlyBudget,
        getRemainingDaysInMonth(),
        activeMonthKey
      ),
    [wallets, transactions, monthlyBudget, activeMonthKey]
  );

  const categoryBudgetProgress = useMemo(
    () => computeCategoryBudgets(CATEGORIES, categoryBudgets, transactions, activeMonthKey),
    [categoryBudgets, transactions, activeMonthKey]
  );

  const debtSummary = useMemo(() => computeDebtSummary(debts), [debts]);

  const streakProfile = useMemo(
    () =>
      computeStreakProfile(
        streakDays,
        summary.monthlyExpense,
        summary.monthlyBudget,
        transactions.length,
        savingsGoals.length,
        wallets.length
      ),
    [
      streakDays,
      summary.monthlyExpense,
      summary.monthlyBudget,
      transactions.length,
      savingsGoals.length,
      wallets.length,
    ]
  );

  const showTransactionFeedback = (createdTxId: string, prevStreak: DailyStreakState) => {
    const streakOutcome = recordDailyTransactionStreak(prevStreak, new Date());

    if (streakOutcome.isFirstTransactionToday) {
      setStreakState(streakOutcome.nextState);
      setProfile((p) => ({
        ...p,
        longestStreak: Math.max(p.longestStreak, streakOutcome.nextState.streakDays),
      }));

      if (streakTimerRef.current) window.clearTimeout(streakTimerRef.current);
      setStreakNotice({
        id: `streak-${Date.now()}`,
        streakDays: streakOutcome.nextState.streakDays,
        deltaDays: streakOutcome.deltaDays,
      });
      streakTimerRef.current = window.setTimeout(() => {
        setStreakNotice(null);
      }, 4200);
    }

    undoSnapshotRef.current = {
      kind: 'create',
      txId: createdTxId,
      prevStreakState: prevStreak,
    };

    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setTopToast({
      id: `toast-${Date.now()}`,
      message: 'Transaksi berhasil ditambahkan',
      undoLabel: 'Urungkan',
    });
    toastTimerRef.current = window.setTimeout(() => {
      setTopToast(null);
      undoSnapshotRef.current = null;
    }, 4500);
  };

  const showNoticeToast = (message: string) => {
    undoSnapshotRef.current = null;
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setTopToast({
      id: `toast-info-${Date.now()}`,
      message,
    });
    toastTimerRef.current = window.setTimeout(() => {
      setTopToast(null);
    }, 3000);
  };

  const addTransaction = (input: NewTransactionInput): Transaction | undefined => {
    const prevStreakSnapshot = streakState;
    const { wallets: nextWallets, transactions: nextTxs, created } = applyTransactionCreate(
      wallets,
      transactions,
      CATEGORIES,
      input,
      `tx-${Date.now()}`,
      getLocalNowDateTimeISO()
    );
    if (!created) return undefined;
    setWallets(nextWallets);
    setTransactions(nextTxs);
    triggerHaptic('success');
    showTransactionFeedback(created.id, prevStreakSnapshot);
    return created;
  };

  const updateTransaction = (txId: string, input: NewTransactionInput) => {
    const { wallets: nextWallets, transactions: nextTxs, updated } = applyTransactionEdit(
      wallets,
      transactions,
      CATEGORIES,
      txId,
      input
    );
    if (!updated) return;
    setWallets(nextWallets);
    setTransactions(nextTxs);
    triggerHaptic('success');
    showNoticeToast('Transaksi diperbarui');
  };

  const deleteTransaction = (txId: string) => {
    const { wallets: nextWallets, transactions: nextTxs, removed, removedIndex } =
      removeTransactionRecord(wallets, transactions, txId);
    if (!removed) return;

    setWallets(nextWallets);
    setTransactions(nextTxs);
    triggerHaptic('warning');

    undoSnapshotRef.current = {
      kind: 'delete',
      deletedTx: removed,
      deletedIndex: removedIndex,
    };
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setTopToast({
      id: `toast-del-${Date.now()}`,
      message: 'Transaksi dihapus',
      undoLabel: 'Urungkan',
    });
    toastTimerRef.current = window.setTimeout(() => {
      setTopToast(null);
      undoSnapshotRef.current = null;
    }, 4500);
  };

  const duplicateTransaction = (tx: Transaction) => {
    if (tx.type === 'transfer') {
      addTransaction({
        type: 'transfer',
        amount: tx.amount,
        title: tx.title,
        categoryId: 'transfer',
        walletId: tx.walletId,
        toWalletId: tx.toWalletId,
        dateISO: tx.dateISO,
        note: tx.note,
        includeInReport: tx.includeInReport,
      });
      return;
    }

    addTransaction({
      type: tx.type,
      amount: tx.amount,
      title: tx.title,
      categoryId: tx.categoryId,
      walletId: tx.walletId,
      dateISO: tx.dateISO,
      note: tx.note,
      includeInReport: tx.includeInReport,
    });
  };

  const addWallet = (input: WalletFormInput) => {
    if (!input.name.trim()) return;
    const newId = `wallet-${Date.now()}`;
    const created = createWalletRecord(input, newId);
    setWallets((prev) => [created, ...prev]);
    setSelectedWalletId(newId);
    triggerHaptic('success');
    showNoticeToast('Dompet baru ditambahkan');
  };

  const updateWallet = (walletId: string, input: WalletFormInput) => {
    if (!input.name.trim()) return;
    const { wallets: nextWallets, transactions: nextTxs } = applyWalletUpdate(
      wallets,
      transactions,
      walletId,
      input
    );
    setWallets(nextWallets);
    setTransactions(nextTxs);
    triggerHaptic('success');
  };

  const deleteWallet = (walletId: string) => {
    const {
      wallets: nextWallets,
      transactions: nextTxs,
      nextSelectedWalletId,
    } = removeWalletAndSyncTransactions(wallets, transactions, walletId, selectedWalletId);
    setWallets(nextWallets);
    setTransactions(nextTxs);
    setSelectedWalletId(nextSelectedWalletId);
    triggerHaptic('warning');
  };

  const addShortcut = (input: CustomShortcutInput) => {
    if (!input.label.trim()) return;
    const created = createCustomShortcut(input, `sc-${Date.now()}`);
    setShortcuts((prev) => [...prev, created]);
  };

  const deleteShortcut = (shortcutId: string) => {
    setShortcuts((prev) => removeShortcutById(prev, shortcutId));
  };

  const toggleFeatureShortcut = (
    action: HomeShortcutAction,
    label: string,
    emoji: string
  ) => {
    const existing = shortcuts.find((s) => s.action === action);
    if (existing) {
      setShortcuts((prev) => removeShortcutById(prev, existing.id));
      return false;
    }
    addShortcut({ action, label, emoji });
    return true;
  };

  // Budgeting
  const updateCategoryBudget = (categoryId: string, limit: number) => {
    const clean = Math.max(0, Math.round(limit));
    setCategoryBudgets((prev) => ({ ...prev, [categoryId]: clean }));
  };

  // Recurring & Subscriptions
  const addRecurringItem = (input: NewRecurringInput) => {
    const cleanAmount = Math.round(input.amount);
    if (!input.title.trim() || !Number.isFinite(cleanAmount) || cleanAmount <= 0) return;
    const created: RecurringItem = {
      id: `rec-${Date.now()}`,
      title: input.title.trim(),
      amount: cleanAmount,
      type: input.type,
      cycle: input.cycle,
      nextDueDateISO: input.nextDueDateISO || getLocalTodayDateKey(),
      categoryId: input.categoryId,
      walletId: input.walletId,
      emoji: input.emoji || 'repeat',
      isActive: true,
      autoLog: input.autoLog ?? false,
      cardColor: input.cardColor || '#1D4ED8',
      kindTag: input.kindTag || 'rutin',
      totalInstallments: input.totalInstallments,
      paidInstallments: input.totalInstallments ? 0 : undefined,
      note: input.note,
      historyDates: [],
    };
    setRecurringItems((prev) => [created, ...prev]);
    triggerHaptic('success');
    showNoticeToast('Jadwal rutin tersimpan');
  };

  const updateRecurringItem = (
    itemId: string,
    patch: Partial<
      Pick<
        RecurringItem,
        'title' | 'amount' | 'type' | 'cycle' | 'nextDueDateISO' | 'categoryId' | 'walletId' | 'emoji' | 'autoLog' | 'cardColor' | 'note'
      >
    >
  ) => {
    setRecurringItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
    );
  };

  const toggleRecurringActive = (itemId: string) => {
    triggerHaptic('toggle');
    setRecurringItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, isActive: !item.isActive } : item))
    );
  };

  const skipRecurringCycle = (itemId: string) => {
    triggerHaptic('tap');
    setRecurringItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              nextDueDateISO: advanceDateByRecurringCycle(item.nextDueDateISO, item.cycle),
            }
          : item
      )
    );
    showNoticeToast('Tagihan dilewati ke periode berikutnya');
  };

  const deleteRecurringItem = (itemId: string) => {
    triggerHaptic('warning');
    setRecurringItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const logRecurringNow = (item: RecurringItem, advanceSchedule = true) => {
    addTransaction({
      type: item.type,
      amount: item.amount,
      title: item.title,
      categoryId: item.categoryId,
      walletId: item.walletId,
      note: item.note ? `${item.note} · ${item.cycle}` : `Rutin (${item.cycle})`,
    });

    if (advanceSchedule) {
      setRecurringItems((prev) =>
        prev.map((rec) => {
          if (rec.id !== item.id) return rec;
          const nextHistory = [rec.nextDueDateISO, ...(rec.historyDates ?? [])].slice(0, 12);
          const nextPaid =
            typeof rec.paidInstallments === 'number' ? rec.paidInstallments + 1 : undefined;
          const finished =
            typeof rec.totalInstallments === 'number' &&
            typeof nextPaid === 'number' &&
            nextPaid >= rec.totalInstallments;
          return {
            ...rec,
            historyDates: nextHistory,
            paidInstallments: nextPaid,
            isActive: finished ? false : rec.isActive,
            nextDueDateISO: advanceDateByRecurringCycle(rec.nextDueDateISO, rec.cycle),
          };
        })
      );
    }
  };

  // Savings Goals
  const addSavingsGoal = (input: NewGoalInput) => {
    const cleanTarget = Math.round(input.targetAmount);
    const cleanCurrent = Math.max(0, Math.round(input.currentAmount));
    if (!input.title.trim() || !Number.isFinite(cleanTarget) || cleanTarget <= 0) return;
    const created: SavingsGoal = {
      id: `goal-${Date.now()}`,
      title: input.title.trim(),
      emoji: input.emoji || 'target',
      targetAmount: cleanTarget,
      currentAmount: cleanCurrent,
      deadlineLabel: input.deadlineLabel.trim() || 'Des 2026',
      accentColor: input.accentColor || '#D2FC2B',
    };
    setSavingsGoals((prev) => [created, ...prev]);
    triggerHaptic('success');
  };

  const contributeToGoal = (goalId: string, amount: number, walletId?: string) => {
    const cleanAmount = Math.round(amount);
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return;
    const targetGoal = savingsGoals.find((g) => g.id === goalId);
    if (!targetGoal) return;

    setSavingsGoals((prev) =>
      prev.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + cleanAmount } : g
      )
    );

    if (walletId) {
      addTransaction({
        type: 'expense',
        amount: cleanAmount,
        title: `Tabung · ${targetGoal.title}`,
        categoryId: 'bills',
        walletId,
        note: 'Setor ke Target Tabungan',
      });
    } else {
      triggerHaptic('success');
    }
  };

  const deleteSavingsGoal = (goalId: string) => {
    triggerHaptic('warning');
    setSavingsGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  // Hutang & Piutang
  const addDebtRecord = (input: NewDebtInput) => {
    const cleanAmount = Math.round(input.amount);
    if (!input.person.trim() || !Number.isFinite(cleanAmount) || cleanAmount <= 0) return;
    const created: DebtRecord = {
      id: `debt-${Date.now()}`,
      person: input.person.trim(),
      kind: input.kind,
      amount: cleanAmount,
      dueDateLabel: input.dueDateLabel.trim() || 'Segera',
      note: input.note?.trim() || undefined,
      isSettled: false,
    };
    setDebts((prev) => [created, ...prev]);
    triggerHaptic('success');
  };

  const toggleDebtSettled = (debtId: string) => {
    triggerHaptic('toggle');
    setDebts((prev) =>
      prev.map((item) => (item.id === debtId ? { ...item, isSettled: !item.isSettled } : item))
    );
  };

  const recordDebtPayment = (
    debtId: string,
    amount: number,
    walletId: string,
    dateISO?: string,
    note?: string
  ) => {
    const cleanAmount = Math.round(amount);
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return;
    const target = debts.find((d) => d.id === debtId);
    if (!target) return;

    const paidAmount = Math.min(cleanAmount, target.amount);
    const remaining = Math.max(0, target.amount - paidAmount);
    const isNowSettled = remaining === 0;

    setDebts((prev) =>
      prev.map((item) => {
        if (item.id !== debtId) return item;
        return {
          ...item,
          amount: isNowSettled ? item.amount : remaining,
          isSettled: isNowSettled,
          note: note?.trim() ? note.trim() : item.note,
        };
      })
    );

    addTransaction({
      type: target.kind === 'hutang' ? 'expense' : 'income',
      amount: paidAmount,
      title:
        target.kind === 'hutang'
          ? `Bayar hutang · ${target.person}`
          : `Terima piutang · ${target.person}`,
      categoryId: target.kind === 'hutang' ? 'bills' : 'cashback',
      walletId,
      dateISO: dateISO ? `${dateISO}T10:00:00` : undefined,
      note: note?.trim() || (isNowSettled ? 'Pelunasan penuh' : 'Pembayaran sebagian'),
    });
  };

  const deleteDebtRecord = (debtId: string) => {
    triggerHaptic('warning');
    setDebts((prev) => prev.filter((item) => item.id !== debtId));
  };

  const addSplitBillResult = (payload: SplitBillCommitPayload) => {
    const debtInputs = buildDebtRecordsFromSplit(payload.calculation, {
      title: payload.title,
      payer: payload.payer,
      payerFriendId: payload.payerFriendId,
      payerFriendName: payload.payerFriendName,
      dueDateLabel: payload.dueDateLabel,
    });

    const nowTs = Date.now();
    const createdDebts: DebtRecord[] = debtInputs.map((d, idx) => ({
      id: `debt-split-${nowTs}-${idx}`,
      person: d.person.trim(),
      kind: d.kind,
      amount: Math.round(d.amount),
      dueDateLabel: d.dueDateLabel.trim() || 'Segera',
      note: d.note?.trim() || undefined,
      isSettled: false,
    }));

    if (createdDebts.length > 0) {
      setDebts((prev) => [...createdDebts, ...prev]);
    }

    if (
      payload.payer === 'self' &&
      payload.recordWalletExpense &&
      payload.calculation.grandTotal > 0 &&
      payload.walletId
    ) {
      const { wallets: nextWallets, transactions: nextTxs, created } = applyTransactionCreate(
        wallets,
        transactions,
        CATEGORIES,
        {
          type: 'expense',
          amount: payload.calculation.grandTotal,
          title: payload.title.trim() || 'Patungan',
          categoryId: payload.categoryId || 'food',
          walletId: payload.walletId,
          note: `Patungan (${payload.calculation.shares.length} orang)`,
        },
        `tx-split-${nowTs}`,
        getLocalNowDateTimeISO()
      );
      if (created) {
        setWallets(nextWallets);
        setTransactions(nextTxs);
        const streakOutcome = recordDailyTransactionStreak(streakState, new Date());
        if (streakOutcome.isFirstTransactionToday) {
          setStreakState(streakOutcome.nextState);
          setProfile((p) => ({
            ...p,
            longestStreak: Math.max(p.longestStreak, streakOutcome.nextState.streakDays),
          }));
        }
      }
    }

    triggerHaptic('success');
    if (createdDebts.length > 0) {
      showNoticeToast(
        payload.payer === 'self'
          ? `Patungan disimpan · ${createdDebts.length} piutang dicatat`
          : `Patungan disimpan · Hutang ke ${createdDebts[0].person} dicatat`
      );
    } else {
      showNoticeToast('Patungan disimpan');
    }
  };

  // Assets & Wealth
  const addAsset = (input: NewAssetInput) => {
    const cleanName = input.name.trim();
    const currentValue = Math.max(0, Math.round(input.currentValue));
    const purchaseValue = Math.max(0, Math.round(input.purchaseValue || currentValue));
    if (!cleanName || currentValue <= 0) return;

    const created: AssetItem = {
      id: `asset-${Date.now()}`,
      name: cleanName,
      category: input.category,
      emoji: input.emoji || 'gem',
      purchaseValue,
      currentValue,
      acquiredDateISO: input.acquiredDateISO ?? getLocalTodayDateKey(),
      quantityLabel: input.quantityLabel?.trim() || undefined,
      note: input.note?.trim() || undefined,
    };
    setAssets((prev) => [created, ...prev]);
    triggerHaptic('success');
    showNoticeToast('Aset baru ditambahkan');
  };

  const updateAsset = (assetId: string, patch: Partial<NewAssetInput>) => {
    setAssets((prev) =>
      prev.map((item) => {
        if (item.id !== assetId) return item;
        return {
          ...item,
          name: patch.name !== undefined ? patch.name.trim() || item.name : item.name,
          category: patch.category ?? item.category,
          emoji: patch.emoji ?? item.emoji,
          purchaseValue:
            patch.purchaseValue !== undefined
              ? Math.max(0, Math.round(patch.purchaseValue))
              : item.purchaseValue,
          currentValue:
            patch.currentValue !== undefined
              ? Math.max(0, Math.round(patch.currentValue))
              : item.currentValue,
          quantityLabel:
            patch.quantityLabel !== undefined ? patch.quantityLabel?.trim() || undefined : item.quantityLabel,
          note: patch.note !== undefined ? patch.note?.trim() || undefined : item.note,
        };
      })
    );
    triggerHaptic('success');
    showNoticeToast('Nilai aset diperbarui');
  };

  const deleteAsset = (assetId: string) => {
    triggerHaptic('warning');
    setAssets((prev) => prev.filter((item) => item.id !== assetId));
    showNoticeToast('Aset dihapus');
  };

  // Profile & Settings
  const updateProfile = (patch: Partial<Pick<UserProfile, 'name' | 'email'>>) => {
    setProfile((prev) => {
      const nextName = patch.name !== undefined ? patch.name.trim() || prev.name : prev.name;
      const nextEmail = patch.email !== undefined ? patch.email.trim() || prev.email : prev.email;
      return {
        ...prev,
        name: nextName,
        email: nextEmail,
        avatarInitial: nextName.charAt(0).toUpperCase() || 'S',
      };
    });
  };

  const togglePinnedBadge = (badgeId: string) => {
    setProfile((prev) => {
      const nextSlots = [...prev.pinnedBadges] as [string | null, string | null, string | null];
      const existingIdx = nextSlots.indexOf(badgeId);
      if (existingIdx !== -1) {
        nextSlots[existingIdx] = null;
      } else {
        const emptyIdx = nextSlots.indexOf(null);
        if (emptyIdx !== -1) {
          nextSlots[emptyIdx] = badgeId;
        } else {
          nextSlots[2] = badgeId;
        }
      }
      return { ...prev, pinnedBadges: nextSlots };
    });
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const exportBackupJson = () => {
    return JSON.stringify(
      {
        app: 'Saku',
        version: '1.2.0',
        exportedAt: new Date().toISOString(),
        wallets,
        transactions,
        shortcuts,
        monthlyBudget,
        categoryBudgets,
        recurringItems,
        savingsGoals,
        debts,
        assets,
        profile,
        settings,
      },
      null,
      2
    );
  };

  const importBackupJson = (
    rawText: string,
    fileName?: string
  ): { ok: boolean; message: string } => {
    const trimmed = rawText.trim();
    const looksLikeCsv =
      Boolean(fileName?.toLowerCase().endsWith('.csv')) ||
      (!trimmed.startsWith('{') && !trimmed.startsWith('['));

    if (looksLikeCsv) {
      const csvResult = parseTransactionsCsv(
        rawText,
        wallets,
        CATEGORIES,
        settings.language
      );
      if (!csvResult.ok) {
        return { ok: false, message: csvResult.message };
      }

      let curWallets = wallets;
      let curTxs = transactions;
      for (const tx of csvResult.transactions) {
        const applied = applyTransactionCreate(
          curWallets,
          curTxs,
          CATEGORIES,
          {
            type: tx.type,
            amount: tx.amount,
            title: tx.title,
            categoryId: tx.categoryId,
            walletId: tx.walletId,
            dateISO: tx.dateISO,
            note: tx.note,
            includeInReport: tx.includeInReport,
          },
          tx.id,
          tx.dateISO
        );
        if (applied.created) {
          curWallets = applied.wallets;
          curTxs = applied.transactions;
        }
      }
      setWallets(curWallets);
      setTransactions(curTxs);
      triggerHaptic('success');
      return { ok: true, message: csvResult.message };
    }

    try {
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      if (!parsed || !Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
        return { ok: false, message: 'Format file cadangan Saku tidak valid.' };
      }
      setWallets(parsed.wallets as Wallet[]);
      setTransactions(parsed.transactions as Transaction[]);
      if (Array.isArray(parsed.shortcuts)) setShortcuts(parsed.shortcuts as HomeShortcut[]);
      if (typeof parsed.monthlyBudget === 'number') setMonthlyBudget(parsed.monthlyBudget);
      if (parsed.categoryBudgets && typeof parsed.categoryBudgets === 'object') {
        setCategoryBudgets(parsed.categoryBudgets as Record<string, number>);
      }
      if (Array.isArray(parsed.recurringItems)) {
        setRecurringItems(parsed.recurringItems as RecurringItem[]);
      }
      if (Array.isArray(parsed.savingsGoals)) {
        setSavingsGoals(parsed.savingsGoals as SavingsGoal[]);
      }
      if (Array.isArray(parsed.debts)) {
        setDebts(parsed.debts as DebtRecord[]);
      }
      if (Array.isArray(parsed.assets)) {
        setAssets(parsed.assets as AssetItem[]);
      }
      if (parsed.profile && typeof parsed.profile === 'object') {
        setProfile((prev) => ({ ...prev, ...(parsed.profile as Partial<UserProfile>) }));
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        const importedSettings = parsed.settings as Partial<AppSettings>;
        setSettings((prev) => ({
          ...prev,
          ...importedSettings,
          theme:
            (importedSettings.theme as string) === 'glass'
              ? INITIAL_SETTINGS.theme
              : (importedSettings.theme ?? prev.theme),
        }));
      }
      return { ok: true, message: 'Data cadangan berhasil dipulihkan.' };
    } catch {
      return { ok: false, message: 'Gagal membaca JSON. Pastikan file tidak rusak.' };
    }
  };

  const enterGuestMode = () => {
    writeStorageFlag(GUEST_MODE_KEY, true);
    setIsGuestMode(true);
    const savedGuest = loadStoredPayload(GUEST_DATA_KEY);
    if (savedGuest) {
      applyPayloadToState(savedGuest);
    } else {
      const freshSeed: LocalSeedPayload = {
        ...buildCleanStarterSeed(),
        settings: loadPersistedSettings(),
        categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
      };
      applyPayloadToState(freshSeed);
      persistStorageValue(GUEST_DATA_KEY, freshSeed);
    }
  };

  const applySetupWizardResult = (result: SetupWizardCommitResult) => {
    // Exit demo mode cleanly if setup is saved
    if (demoModeRef.current) {
      writeStorageFlag(DEMO_MODE_KEY, false);
      setDemoModeEnabled(false);
      removeStorageItem(REAL_STASH_KEY);
    }

    setSettings((prev) => ({ ...prev, ...result.settingsPatch }));
    setWallets((prev) => {
      const hasOnlyStarter = prev.length === 1 && prev[0].id === 'dompet-utama';
      if (hasOnlyStarter || prev.length === 0) {
        return [result.wallet];
      }
      return [result.wallet, ...prev.filter((w) => w.id !== result.wallet.id)];
    });
    setSelectedWalletId(result.wallet.id);

    if (result.recurringItems.length > 0) {
      setRecurringItems((prev) => {
        const existingIds = new Set(prev.map((i) => i.id));
        const additions = result.recurringItems.filter((item) => !existingIds.has(item.id));
        return [...additions, ...prev];
      });
    }

    if (monthlyBudget === 0 && result.suggestedMonthlyBudget > 0) {
      setMonthlyBudget(result.suggestedMonthlyBudget);
    }

    if (transactions.length === 0) {
      setShortcuts(result.shortcuts);
    }

    showNoticeToast(
      settings.language === 'English'
        ? 'Your Saku wallet is ready!'
        : 'Dompet Saku kamu sudah siap digunakan!'
    );
  };

  const toggleDemoMode = async (enable: boolean): Promise<void> => {
    if (enable === demoModeRef.current) return;

    if (enable) {
      if (!cloudUser) {
        const currentReal = latestCloudPayloadRef.current;
        persistStorageValue(REAL_STASH_KEY, currentReal);
        if (isGuestModeRef.current) {
          persistStorageValue(GUEST_DATA_KEY, currentReal);
        }
      }
      writeStorageFlag(DEMO_MODE_KEY, true);
      setDemoModeEnabled(true);
      const demoPayload = buildDemoFinanceDataset(settings, DEFAULT_CATEGORY_BUDGETS);
      applyPayloadToState(demoPayload, true);
      showNoticeToast(
        settings.language === 'English'
          ? 'Demo data turned on · Real data stays safe'
          : 'Data demo diaktifkan · Data aslimu tetap aman'
      );
      return;
    }

    writeStorageFlag(DEMO_MODE_KEY, false);
    setDemoModeEnabled(false);

    if (cloudUser) {
      setCloudSyncStatus('syncing');
      try {
        const cleanStarterSeed: LocalSeedPayload = {
          ...buildCleanStarterSeed({
            name: cloudUser.displayName,
            email: cloudUser.email,
          }),
          categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
        };
        const res = await hydrateOrSeedUserCloudData(cloudUser, cleanStarterSeed);
        syncIndexRef.current = res.syncIndex;
        hydratedUidRef.current = cloudUser.uid;
        cloudVerifiedUidRef.current = cloudUser.uid;
        const restoredPayload: LocalSeedPayload = {
          profile: res.snapshot.profile,
          streakState: res.snapshot.streakState,
          monthlyBudget: res.snapshot.monthlyBudget,
          settings: { ...INITIAL_SETTINGS, ...res.snapshot.settings },
          categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS, ...res.snapshot.categoryBudgets },
          wallets: res.snapshot.wallets,
          transactions: res.snapshot.transactions,
          recurringItems: res.snapshot.recurringItems,
          savingsGoals: res.snapshot.savingsGoals,
          debts: res.snapshot.debts,
          assets: res.snapshot.assets,
          shortcuts: res.snapshot.shortcuts,
        };
        applyPayloadToState(restoredPayload);
        saveCloudCache(cloudUser.uid, restoredPayload);
        setCloudSyncStatus('synced');
      } catch (err) {
        console.error('Failed to restore cloud data after demo mode:', err);
        setCloudSyncStatus('error');
      }
    } else {
      const stashed = loadStoredPayload(REAL_STASH_KEY) ?? loadStoredPayload(GUEST_DATA_KEY);
      removeStorageItem(REAL_STASH_KEY);
      if (stashed) {
        applyPayloadToState(stashed);
      } else {
        applyPayloadToState({
          ...buildCleanStarterSeed(),
          settings,
          categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
        });
      }
    }

    showNoticeToast(
      settings.language === 'English'
        ? 'Demo data turned off · Your real data is back'
        : 'Data demo dimatikan · Data aslimu kembali ditampilkan'
    );
  };

  const resolveAccountBindConflict = async (choice: BindConflictResolution): Promise<void> => {
    const conflict = pendingBindRef.current;
    if (!conflict || !cloudUser) return;
    setIsAuthBusy(true);
    try {
      let targetPayload: LocalSeedPayload;
      if (choice === 'merge') {
        targetPayload = mergeFinancePayloads(conflict.cloudPayload, conflict.guestPayload);
      } else if (choice === 'keep-guest') {
        targetPayload = {
          ...conflict.guestPayload,
          profile: {
            ...conflict.guestPayload.profile,
            name:
              conflict.guestPayload.profile.name &&
              conflict.guestPayload.profile.name !== 'Pengguna Saku'
                ? conflict.guestPayload.profile.name
                : conflict.displayName || 'Pengguna Saku',
            email: conflict.email || conflict.guestPayload.profile.email,
          },
        };
      } else {
        targetPayload = conflict.cloudPayload;
      }

      if (choice === 'keep-cloud') {
        syncIndexRef.current = createEmptyCloudSyncIndex();
        const inspected = await hydrateOrSeedUserCloudData(cloudUser, conflict.cloudPayload);
        syncIndexRef.current = inspected.syncIndex;
        applyPayloadToState({
          ...conflict.cloudPayload,
          ...inspected.snapshot,
          settings: { ...INITIAL_SETTINGS, ...inspected.snapshot.settings },
          categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS, ...inspected.snapshot.categoryBudgets },
        });
      } else {
        const replaced = await resetUserCloudAccount(cloudUser.uid, targetPayload);
        syncIndexRef.current = replaced.syncIndex;
        applyPayloadToState({
          ...targetPayload,
          ...replaced.snapshot,
          settings: { ...INITIAL_SETTINGS, ...replaced.snapshot.settings },
          categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS, ...replaced.snapshot.categoryBudgets },
        });
      }

      hydratedUidRef.current = cloudUser.uid;
      cloudVerifiedUidRef.current = cloudUser.uid;
      saveCloudCache(cloudUser.uid, latestCloudPayloadRef.current);
      writeStorageFlag(GUEST_MODE_KEY, false);
      setIsGuestMode(false);
      writeStorageFlag(DEMO_MODE_KEY, false);
      setDemoModeEnabled(false);
      removeStorageItem(GUEST_DATA_KEY);
      removeStorageItem(REAL_STASH_KEY);
      setPendingBindConflict(null);
      setPostLoginDecision(null);
      setIsResolvingCloudAuth(false);
      setCloudResolveError(null);
      setCloudSyncStatus('synced');
      attachCloudLiveSubscription(cloudUser.uid, () => true);

      showNoticeToast(
        settings.language === 'English'
          ? 'Google account linked & synced!'
          : 'Akun Google berhasil ditautkan & disinkronkan!'
      );
    } catch (err) {
      console.error('Failed to resolve bind conflict:', err);
      showNoticeToast(
        settings.language === 'English'
          ? 'Failed to sync account data. Check connection.'
          : 'Gagal menyinkronkan data akun. Periksa koneksi internet.'
      );
    } finally {
      setIsAuthBusy(false);
    }
  };

  const cancelAccountBind = async (): Promise<void> => {
    const conflict = pendingBindRef.current;
    if (!conflict || isAuthBusy) return;
    setIsAuthBusy(true);
    try {
      pendingAuthIntentRef.current = null;
      writeSessionAuthIntent(null);
      persistStorageValue(GUEST_DATA_KEY, conflict.guestPayload);
      writeStorageFlag(GUEST_MODE_KEY, true);
      setIsGuestMode(true);
      setPendingBindConflict(null);
      setPostLoginDecision(null);
      setIsResolvingCloudAuth(false);
      setCloudResolveError(null);
      await signOutFirebase();
      showNoticeToast(
        settings.language === 'English'
          ? 'Bind cancelled · Local guest data kept'
          : 'Bind akun dibatalkan · Data Guest tetap aman di perangkat'
      );
    } finally {
      setIsAuthBusy(false);
    }
  };

  const resetAccountData = async (): Promise<boolean> => {
    if (demoModeRef.current) {
      writeStorageFlag(DEMO_MODE_KEY, false);
      setDemoModeEnabled(false);
    }
    removeStorageItem(REAL_STASH_KEY);

    if (!cloudUser) {
      const freshGuest: LocalSeedPayload = {
        ...buildCleanStarterSeed(),
        settings: { ...INITIAL_SETTINGS, language: settings.language, theme: settings.theme },
        categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
      };
      applyPayloadToState(freshGuest);
      persistStorageValue(GUEST_DATA_KEY, freshGuest);
      setIsAppLocked(false);
      saveStoredSecurityPin(null);
      setTopToast(null);
      setStreakNotice(null);
      undoSnapshotRef.current = null;
      showNoticeToast(
        settings.language === 'English'
          ? 'Local data cleared and reset.'
          : 'Semua data lokal berhasil dihapus dan dikembalikan ke awal.'
      );
      return true;
    }

    setIsAuthBusy(true);
    try {
      const cleanSeed: LocalSeedPayload = {
        ...buildCleanStarterSeed({
          name: cloudUser.displayName,
          email: cloudUser.email,
        }),
        categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
      };
      const { snapshot, syncIndex } = await resetUserCloudAccount(cloudUser.uid, cleanSeed);
      syncIndexRef.current = syncIndex;
      cloudVerifiedUidRef.current = cloudUser.uid;
      clearCloudCacheForUid(cloudUser.uid);
      setWallets(snapshot.wallets);
      setTransactions(snapshot.transactions);
      setShortcuts(snapshot.shortcuts);
      setSelectedWalletId(snapshot.wallets[0]?.id ?? 'dompet-utama');
      setMonthlyBudget(snapshot.monthlyBudget);
      setCategoryBudgets({ ...DEFAULT_CATEGORY_BUDGETS, ...snapshot.categoryBudgets });
      setRecurringItems(snapshot.recurringItems);
      setSavingsGoals(snapshot.savingsGoals);
      setDebts(snapshot.debts);
      setAssets(snapshot.assets);
      setProfile(snapshot.profile);
      setSettings({ ...INITIAL_SETTINGS, ...snapshot.settings });
      setIsAppLocked(false);
      saveStoredSecurityPin(null);
      setStreakState(snapshot.streakState);
      setTopToast(null);
      setStreakNotice(null);
      undoSnapshotRef.current = null;
      showNoticeToast(
        settings.language === 'English'
          ? 'All account data deleted and reset.'
          : 'Semua data akun berhasil dihapus dan dikembalikan ke awal.'
      );
      return true;
    } catch (err) {
      console.error('Failed to reset account data:', err);
      showNoticeToast(
        settings.language === 'English'
          ? 'Failed to reset account data. Check connection.'
          : 'Gagal mereset data akun. Periksa koneksi internet.'
      );
      return false;
    } finally {
      setIsAuthBusy(false);
    }
  };

  const dismissTopToast = () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setTopToast(null);
  };

  const dismissStreakNotice = () => {
    if (streakTimerRef.current) window.clearTimeout(streakTimerRef.current);
    setStreakNotice(null);
  };

  const undoTopToast = () => {
    const snap = undoSnapshotRef.current;
    if (!snap) return;
    triggerHaptic('tap');
    undoSnapshotRef.current = null;
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);

    if (snap.kind === 'create') {
      const { wallets: nextWallets, transactions: nextTxs } = removeTransactionRecord(
        wallets,
        transactions,
        snap.txId
      );
      setWallets(nextWallets);
      setTransactions(nextTxs);
      setStreakState(snap.prevStreakState);
      if (streakTimerRef.current) window.clearTimeout(streakTimerRef.current);
      setStreakNotice(null);
      setTopToast({
        id: `toast-undo-${Date.now()}`,
        message: 'Transaksi dibatalkan',
      });
    } else {
      const { wallets: nextWallets, transactions: nextTxs } = restoreDeletedTransaction(
        wallets,
        transactions,
        snap.deletedTx,
        snap.deletedIndex
      );
      setWallets(nextWallets);
      setTransactions(nextTxs);
      setTopToast({
        id: `toast-restore-${Date.now()}`,
        message: 'Transaksi dipulihkan',
      });
    }

    toastTimerRef.current = window.setTimeout(() => {
      setTopToast(null);
    }, 2400);
  };

  const triggerTestReminder = async (reminder?: ScheduledBillReminder) => {
    const target = reminder ?? notificationSync?.scheduled[0];
    return triggerTestBillNotification(target);
  };

  const resolvePostLoginDecision = (choice: 'setup' | 'empty' | 'dismiss') => {
    if (cloudUser?.uid && choice === 'empty') {
      markEmptyPromptForUid(cloudUser.uid);
    }
    setPostLoginDecision(null);
  };

  const retryCloudResolution = () => {
    retryCloudResolutionRef.current?.();
  };

  const runGoogleAuth = async (intent: AuthIntent): Promise<boolean> => {
    if (isAuthBusy) return false;
    if (intent === 'bind' && isGuestModeRef.current && !demoModeRef.current) {
      persistStorageValue(GUEST_DATA_KEY, latestCloudPayloadRef.current);
    }
    setIsAuthBusy(true);
    setAuthError(null);
    pendingAuthIntentRef.current = intent;
    writeSessionAuthIntent(intent);
    try {
      await signInWithGooglePopup();
      if (intent === 'login') {
        showNoticeToast(
          settings.language === 'English'
            ? 'Signed in with Google · Cloud sync active'
            : 'Berhasil masuk dengan Google · Sinkron cloud aktif'
        );
      }
      return true;
    } catch (err) {
      pendingAuthIntentRef.current = null;
      writeSessionAuthIntent(null);
      const msg = err instanceof Error ? err.message : '';
      let errorText: string;
      if (msg.includes('popup-closed-by-user')) {
        errorText =
          settings.language === 'English'
            ? 'Google sign-in popup was closed before finishing.'
            : 'Jendela masuk Google ditutup sebelum selesai.';
      } else if (msg.includes('popup-blocked')) {
        errorText =
          settings.language === 'English'
            ? 'Popup blocked by browser. Allow popups for Saku and try again.'
            : 'Popup login diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.';
      } else if (
        msg.includes('operation-not-supported-in-this-environment') ||
        msg.includes('disallowed_useragent') ||
        msg.includes('web-storage-unsupported')
      ) {
        errorText =
          settings.language === 'English'
            ? 'Google sign-in popup is restricted inside this Android WebView. Use "Continue without an account" for offline use or open the Web app to sync.'
            : 'Popup login Google dibatasi di WebView Android. Kamu bisa pakai "Lanjutkan tanpa akun" secara penuh di APK atau sinkron lewat versi Web PWA.';
      } else if (msg.includes('unauthorized-domain')) {
        errorText =
          settings.language === 'English'
            ? 'This domain is not yet listed in Firebase Authorized Domains.'
            : 'Domain belum didaftarkan di Authorized Domains Firebase Console.';
      } else if (msg.includes('network-request-failed')) {
        errorText =
          settings.language === 'English'
            ? 'Network error. Check your internet connection.'
            : 'Koneksi bermasalah. Periksa internetmu lalu coba lagi.';
      } else {
        errorText =
          settings.language === 'English'
            ? 'Could not sign in with Google. Please try again.'
            : 'Gagal masuk dengan Google. Silakan coba lagi.';
      }
      setAuthError(errorText);
      showNoticeToast(errorText);
      return false;
    } finally {
      setIsAuthBusy(false);
    }
  };

  const signInWithGoogle = () => runGoogleAuth('login');
  const bindGuestWithGoogle = () => runGoogleAuth('bind');

  const clearTransientFeedback = () => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (streakTimerRef.current) {
      window.clearTimeout(streakTimerRef.current);
      streakTimerRef.current = null;
    }
    undoSnapshotRef.current = null;
    setTopToast(null);
    setStreakNotice(null);
  };

  const signOutCloud = async (): Promise<void> => {
    if (isAuthBusy) return;
    setIsAuthBusy(true);
    try {
      clearTransientFeedback();
      clearCloudCacheForUid(cloudUser?.uid);
      pendingAuthIntentRef.current = null;
      writeSessionAuthIntent(null);
      clearEmptyPromptSessionHistory();
      writeStorageFlag(GUEST_MODE_KEY, false);
      writeStorageFlag(DEMO_MODE_KEY, false);
      removeStorageItem(REAL_STASH_KEY);
      setIsGuestMode(false);
      setDemoModeEnabled(false);
      setPendingBindConflict(null);
      setPostLoginDecision(null);
      setIsResolvingCloudAuth(false);
      setCloudResolveError(null);
      setIsAppLocked(false);
      setActiveTab('home');
      setMoreSection('hub');
      await signOutFirebase();
      showNoticeToast(
        settings.language === 'English'
          ? 'Signed out from Google account'
          : 'Berhasil keluar dari akun Google'
      );
    } finally {
      setIsAuthBusy(false);
    }
  };

  const refreshHomeData = async (): Promise<void> => {
    try {
      await fetchLiveMarketRates(true);
      setMarketRatesRefreshKey((k) => k + 1);
    } catch {
      // ignore rate network errors during refresh
    }

    try {
      const notifRes = await syncRecurringBillNotifications(
        recurringItems,
        wallets,
        settings.remindersEnabled
      );
      setNotificationSync(notifRes);
    } catch {
      // ignore notification refresh errors
    }

    if (cloudUser && !demoModeRef.current) {
      setCloudSyncStatus('syncing');
      try {
        const cleanStarterSeed: LocalSeedPayload = {
          ...buildCleanStarterSeed({
            name: cloudUser.displayName,
            email: cloudUser.email,
          }),
          settings: loadPersistedSettings(),
          categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
        };
        const inspected = await inspectUserCloudAccount(cloudUser, cleanStarterSeed);
        if (inspected.exists && inspected.snapshot && inspected.syncIndex) {
          syncIndexRef.current = inspected.syncIndex;
          hydratedUidRef.current = cloudUser.uid;
          cloudVerifiedUidRef.current = cloudUser.uid;
          const refreshedPayload: LocalSeedPayload = {
            ...cleanStarterSeed,
            ...inspected.snapshot,
            settings: {
              ...INITIAL_SETTINGS,
              ...inspected.snapshot.settings,
            },
            categoryBudgets: {
              ...DEFAULT_CATEGORY_BUDGETS,
              ...inspected.snapshot.categoryBudgets,
            },
          };
          applyPayloadToState(refreshedPayload);
          saveCloudCache(cloudUser.uid, refreshedPayload);
        }
        setCloudSyncStatus('synced');
      } catch (err) {
        console.error('Pull-to-refresh cloud sync failed:', err);
        setCloudSyncStatus('error');
        showNoticeToast(
          settings.language === 'English'
            ? 'Market rates updated · Cloud sync paused offline'
            : 'Kurs pasar diperbarui · Sinkron cloud menunggu koneksi'
        );
        return;
      }
    }

    showNoticeToast(
      settings.language === 'English'
        ? 'Data & market rates updated'
        : 'Data & kurs pasar diperbarui'
    );
  };

  const exitGuestToLogin = () => {
    clearTransientFeedback();
    pendingAuthIntentRef.current = null;
    writeSessionAuthIntent(null);
    writeStorageFlag(GUEST_MODE_KEY, false);
    setIsGuestMode(false);
    writeStorageFlag(DEMO_MODE_KEY, false);
    setDemoModeEnabled(false);
    setPostLoginDecision(null);
    setActiveTab('home');
    setMoreSection('hub');
  };

  return {
    wallets,
    transactions,
    shortcuts,
    summary,
    monthlyBudget,
    setMonthlyBudget,
    categoryBudgetProgress,
    updateCategoryBudget,
    recurringItems,
    addRecurringItem,
    updateRecurringItem,
    toggleRecurringActive,
    skipRecurringCycle,
    deleteRecurringItem,
    logRecurringNow,
    savingsGoals,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
    debts,
    debtSummary,
    assets,
    addAsset,
    updateAsset,
    deleteAsset,
    addDebtRecord,
    addSplitBillResult,
    toggleDebtSettled,
    recordDebtPayment,
    deleteDebtRecord,
    profile,
    updateProfile,
    togglePinnedBadge,
    settings,
    updateSettings,
    isAppLocked,
    unlockApp: () => setIsAppLocked(false),
    lockAppNow: () => setIsAppLocked(true),
    notificationSync,
    triggerTestReminder,
    topToast,
    streakNotice,
    showNoticeToast,
    dismissTopToast,
    dismissStreakNotice,
    undoTopToast,
    streakDays,
    streakProfile,
    activeTab,
    setActiveTab,
    moreSection,
    setMoreSection,
    selectedWalletId,
    setSelectedWalletId,
    isBalanceHidden,
    toggleBalanceHidden: () => {
      triggerHaptic('toggle');
      setIsBalanceHidden((v) => !v);
    },
    showTicker,
    toggleTicker: () => {
      triggerHaptic('toggle');
      setSettings((prev) => ({ ...prev, showTicker: !prev.showTicker }));
    },
    addTransaction,
    updateTransaction,
    deleteTransaction,
    duplicateTransaction,
    addWallet,
    updateWallet,
    deleteWallet,
    addShortcut,
    deleteShortcut,
    toggleFeatureShortcut,
    exportBackupJson,
    importBackupJson,
    resetAccountData,
    authReady,
    isResolvingCloudAuth,
    cloudResolveError,
    cloudUser,
    isGuestMode,
    demoModeEnabled,
    pendingBindConflict,
    postLoginDecision,
    cloudPhotoUrl: cloudUser?.photoURL ?? null,
    cloudSyncStatus,
    isAuthBusy,
    authError,
    enterGuestMode,
    exitGuestToLogin,
    applySetupWizardResult,
    toggleDemoMode,
    resolveAccountBindConflict,
    cancelAccountBind,
    resolvePostLoginDecision,
    retryCloudResolution,
    signInWithGoogle,
    bindGuestWithGoogle,
    signOutCloud,
    refreshHomeData,
    marketRatesRefreshKey,
  };
}
