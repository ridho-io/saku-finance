import {
  buildCleanStarterSeed,
  INITIAL_ASSETS,
  INITIAL_BUDGET_LIMIT,
  INITIAL_DEBTS,
  INITIAL_GOALS,
  INITIAL_PROFILE,
  INITIAL_RECURRING,
  INITIAL_SETTINGS,
  INITIAL_SHORTCUTS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
} from '../data/mockFinance';
import type { LocalSeedPayload } from '../services/firebaseSync';
import type {
  AppSettings,
  AssetItem,
  DebtRecord,
  HomeShortcut,
  RecurringItem,
  SavingsGoal,
  Transaction,
  UserProfile,
  Wallet,
} from '../types/finance';

export type BindAccountStrategy =
  | 'seed-fresh'
  | 'use-cloud'
  | 'upload-guest'
  | 'prompt-conflict';

export type BindConflictResolution = 'merge' | 'keep-guest' | 'keep-cloud';

export interface AccountBindConflictState {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  hasCloudData: boolean;
  guestPayload: LocalSeedPayload;
  cloudPayload: LocalSeedPayload;
}

const DEFAULT_WALLET_IDS = new Set(['dompet-utama']);
const DEFAULT_SHORTCUT_IDS = new Set([
  'sc-income',
  'sc-ai-input',
  'sc-coffee',
  'sc-food',
  'sc-emoney',
  'sc-analytics',
]);

/**
 * Determines whether a finance payload contains meaningful user-entered data
 * beyond the untouched clean starter state.
 */
export function hasMeaningfulFinanceData(
  payload: Pick<
    LocalSeedPayload,
    'wallets' | 'transactions' | 'recurringItems' | 'savingsGoals' | 'debts' | 'assets'
  > &
    Partial<Pick<LocalSeedPayload, 'monthlyBudget' | 'shortcuts' | 'profile' | 'streakState'>>
): boolean {
  if (payload.transactions.length > 0) return true;
  if (payload.recurringItems.length > 0) return true;
  if (payload.savingsGoals.length > 0) return true;
  if (payload.debts.length > 0) return true;
  if (payload.assets.length > 0) return true;
  if ((payload.monthlyBudget ?? 0) > 0) return true;

  if (payload.wallets.length !== 1) return true;
  const onlyWallet = payload.wallets[0];
  if (
    !onlyWallet ||
    !DEFAULT_WALLET_IDS.has(onlyWallet.id) ||
    onlyWallet.balance !== 0 ||
    onlyWallet.name !== 'Dompet Tunai' ||
    (onlyWallet.cardDesign && onlyWallet.cardDesign !== 'default') ||
    Boolean(onlyWallet.cardCustom)
  ) {
    return true;
  }

  if (
    payload.shortcuts?.some((s) => s.isCustom || !DEFAULT_SHORTCUT_IDS.has(s.id))
  ) {
    return true;
  }

  if (payload.profile?.pinnedBadges?.some(Boolean)) {
    return true;
  }

  if (
    (payload.streakState?.streakDays ?? 1) > 1 ||
    Boolean(payload.streakState?.lastStreakDateYMD)
  ) {
    return true;
  }

  return false;
}

export type CloudLoginOutcome = 'force-setup' | 'go-home' | 'ask-setup';

/**
 * Determines where a pure Google Account Login should route the user:
 * - Never registered in Saku before -> force-setup immediately (no prompt)
 * - Existing registered account with saved records -> go straight to Home
 * - Existing registered account with empty data -> prompt user (setup vs empty home)
 */
export function resolveCloudLoginOutcome(params: {
  exists: boolean;
  hasCloudData: boolean;
}): CloudLoginOutcome {
  if (!params.exists) return 'force-setup';
  if (params.hasCloudData) return 'go-home';
  return 'ask-setup';
}

/**
 * Resolves how guest local data and signed-in Google cloud data should be reconciled
 * when the user explicitly binds their local guest workspace to a Google account.
 *
 * - Brand-new Saku account (!cloudAccountExists) + guest data -> upload guest directly
 * - Already-registered Saku account (cloudAccountExists, with or without cloud data) + guest data -> prompt merge vs replace
 * - No guest data + cloud data -> load cloud
 * - No guest data + no cloud data -> fresh/ask setup
 */
export function resolveGuestToCloudBindPlan(
  hasGuestData: boolean,
  hasCloudData: boolean,
  cloudAccountExists = true
): BindAccountStrategy {
  if (hasGuestData) {
    return cloudAccountExists ? 'prompt-conflict' : 'upload-guest';
  }
  if (hasCloudData) return 'use-cloud';
  return 'seed-fresh';
}

function mergeById<T extends { id: string }>(
  primary: T[],
  secondary: T[],
  remapId?: (item: T, existingIds: Set<string>) => T
): T[] {
  const result = [...primary];
  const seen = new Set(primary.map((item) => item.id));
  for (const item of secondary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
      continue;
    }
    if (remapId) {
      const remapped = remapId(item, seen);
      seen.add(remapped.id);
      result.push(remapped);
    }
  }
  return result;
}

/**
 * Non-destructively merges local guest records into an existing Google cloud account payload.
 * Preserves unique IDs and re-links guest transactions/recurring items if starter wallet IDs collide.
 */
export function mergeFinancePayloads(
  cloudPayload: LocalSeedPayload,
  guestPayload: LocalSeedPayload
): LocalSeedPayload {
  const cloudBaseWallets = cloudPayload.wallets.filter((w) => {
    const isUntouchedCloudStarter =
      guestPayload.wallets.length > 0 &&
      cloudPayload.wallets.length === 1 &&
      w.id === 'dompet-utama' &&
      w.balance === 0 &&
      w.name === 'Dompet Tunai' &&
      (!w.cardDesign || w.cardDesign === 'default') &&
      !w.cardCustom &&
      cloudPayload.transactions.every((tx) => tx.walletId !== w.id && tx.toWalletId !== w.id) &&
      cloudPayload.recurringItems.every((rec) => rec.walletId !== w.id);
    return !isUntouchedCloudStarter;
  });

  const cloudWalletIds = new Set(cloudBaseWallets.map((w) => w.id));
  const walletIdRemap = new Map<string, string>();
  const guestWalletsNormalized: Wallet[] = [];

  for (const w of guestPayload.wallets) {
    const isUntouchedStarter =
      w.id === 'dompet-utama' &&
      w.balance === 0 &&
      w.name === 'Dompet Tunai' &&
      (!w.cardDesign || w.cardDesign === 'default') &&
      !w.cardCustom &&
      cloudWalletIds.has('dompet-utama') &&
      guestPayload.transactions.every((tx) => tx.walletId !== w.id && tx.toWalletId !== w.id);

    if (isUntouchedStarter) {
      continue;
    }

    if (cloudWalletIds.has(w.id)) {
      const newId = `${w.id}-lokal`;
      let uniqueId = newId;
      let counter = 2;
      while (cloudWalletIds.has(uniqueId)) {
        uniqueId = `${newId}-${counter}`;
        counter += 1;
      }
      cloudWalletIds.add(uniqueId);
      walletIdRemap.set(w.id, uniqueId);
      guestWalletsNormalized.push({ ...w, id: uniqueId });
    } else {
      cloudWalletIds.add(w.id);
      guestWalletsNormalized.push(w);
    }
  }

  const wallets = [...cloudBaseWallets, ...guestWalletsNormalized];

  const remappedGuestTxs: Transaction[] = guestPayload.transactions.map((tx) => ({
    ...tx,
    walletId: walletIdRemap.get(tx.walletId) ?? tx.walletId,
    toWalletId: tx.toWalletId ? (walletIdRemap.get(tx.toWalletId) ?? tx.toWalletId) : undefined,
  }));

  const transactions = mergeById(cloudPayload.transactions, remappedGuestTxs, (tx, seen) => {
    let candidate = `${tx.id}-lokal`;
    let idx = 2;
    while (seen.has(candidate)) {
      candidate = `${tx.id}-lokal-${idx}`;
      idx += 1;
    }
    return { ...tx, id: candidate };
  }).sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  const remappedGuestRecurring: RecurringItem[] = guestPayload.recurringItems.map((item) => ({
    ...item,
    walletId: walletIdRemap.get(item.walletId) ?? item.walletId,
  }));

  const recurringItems = mergeById(cloudPayload.recurringItems, remappedGuestRecurring, (item, seen) => {
    let candidate = `${item.id}-lokal`;
    let idx = 2;
    while (seen.has(candidate)) {
      candidate = `${item.id}-lokal-${idx}`;
      idx += 1;
    }
    return { ...item, id: candidate };
  });

  const savingsGoals = mergeById<SavingsGoal>(
    cloudPayload.savingsGoals,
    guestPayload.savingsGoals,
    (g, seen) => {
      let candidate = `${g.id}-lokal`;
      let idx = 2;
      while (seen.has(candidate)) {
        candidate = `${g.id}-lokal-${idx}`;
        idx += 1;
      }
      return { ...g, id: candidate };
    }
  );

  const debts = mergeById<DebtRecord>(cloudPayload.debts, guestPayload.debts, (d, seen) => {
    let candidate = `${d.id}-lokal`;
    let idx = 2;
    while (seen.has(candidate)) {
      candidate = `${d.id}-lokal-${idx}`;
      idx += 1;
    }
    return { ...d, id: candidate };
  });

  const assets = mergeById<AssetItem>(cloudPayload.assets, guestPayload.assets, (a, seen) => {
    let candidate = `${a.id}-lokal`;
    let idx = 2;
    while (seen.has(candidate)) {
      candidate = `${a.id}-lokal-${idx}`;
      idx += 1;
    }
    return { ...a, id: candidate };
  });

  const shortcuts = mergeById<HomeShortcut>(cloudPayload.shortcuts, guestPayload.shortcuts);

  const mergedCategoryBudgets: Record<string, number> = {
    ...cloudPayload.categoryBudgets,
  };
  for (const [key, val] of Object.entries(guestPayload.categoryBudgets)) {
    if (!(key in mergedCategoryBudgets) || mergedCategoryBudgets[key] === 0) {
      mergedCategoryBudgets[key] = val;
    }
  }

  const pinnedMerged: [string | null, string | null, string | null] = [
    ...cloudPayload.profile.pinnedBadges,
  ] as [string | null, string | null, string | null];
  for (const badge of guestPayload.profile.pinnedBadges) {
    if (badge && !pinnedMerged.includes(badge)) {
      const emptyIdx = pinnedMerged.indexOf(null);
      if (emptyIdx !== -1) pinnedMerged[emptyIdx] = badge;
    }
  }

  const profile: UserProfile = {
    name:
      cloudPayload.profile.name !== 'Pengguna Saku'
        ? cloudPayload.profile.name
        : guestPayload.profile.name,
    email: cloudPayload.profile.email || guestPayload.profile.email,
    avatarInitial:
      cloudPayload.profile.name !== 'Pengguna Saku'
        ? cloudPayload.profile.avatarInitial
        : guestPayload.profile.avatarInitial,
    longestStreak: Math.max(
      cloudPayload.profile.longestStreak,
      guestPayload.profile.longestStreak
    ),
    pinnedBadges: pinnedMerged,
  };

  return {
    profile,
    streakState: {
      streakDays: Math.max(cloudPayload.streakState.streakDays, guestPayload.streakState.streakDays),
      lastStreakDateYMD:
        cloudPayload.streakState.lastStreakDateYMD && guestPayload.streakState.lastStreakDateYMD
          ? cloudPayload.streakState.lastStreakDateYMD >= guestPayload.streakState.lastStreakDateYMD
            ? cloudPayload.streakState.lastStreakDateYMD
            : guestPayload.streakState.lastStreakDateYMD
          : cloudPayload.streakState.lastStreakDateYMD ?? guestPayload.streakState.lastStreakDateYMD,
    },
    monthlyBudget:
      cloudPayload.monthlyBudget > 0 ? cloudPayload.monthlyBudget : guestPayload.monthlyBudget,
    settings: {
      ...guestPayload.settings,
      ...cloudPayload.settings,
    },
    categoryBudgets: mergedCategoryBudgets,
    wallets,
    transactions,
    recurringItems,
    savingsGoals,
    debts,
    assets,
    shortcuts,
  };
}

/**
 * Produces a rich, deterministic Demo Dataset for onboarding exploration and Settings toggle.
 * Keeps UI theme, accent, language, and currency preferences intact so the toggle feels native.
 */
export function buildDemoFinanceDataset(
  preferredSettings?: Partial<AppSettings>,
  defaultCategoryBudgets: Record<string, number> = {}
): LocalSeedPayload {
  const starter = buildCleanStarterSeed();
  return {
    profile: {
      ...INITIAL_PROFILE,
      pinnedBadges: [...INITIAL_PROFILE.pinnedBadges] as [string | null, string | null, string | null],
    },
    streakState: {
      streakDays: 7,
      lastStreakDateYMD: starter.streakState.lastStreakDateYMD,
    },
    monthlyBudget: INITIAL_BUDGET_LIMIT,
    settings: {
      ...INITIAL_SETTINGS,
      ...preferredSettings,
    },
    categoryBudgets: { ...defaultCategoryBudgets },
    wallets: INITIAL_WALLETS.map((w) => ({
      ...w,
      cardCustom: w.cardCustom ? { ...w.cardCustom } : undefined,
    })),
    transactions: INITIAL_TRANSACTIONS.map((tx) => ({ ...tx })),
    recurringItems: INITIAL_RECURRING.map((item) => ({
      ...item,
      historyDates: item.historyDates ? [...item.historyDates] : undefined,
    })),
    savingsGoals: INITIAL_GOALS.map((g) => ({ ...g })),
    debts: INITIAL_DEBTS.map((d) => ({ ...d })),
    assets: INITIAL_ASSETS.map((a) => ({ ...a })),
    shortcuts: INITIAL_SHORTCUTS.map((sc) => ({
      ...sc,
      preset: sc.preset ? { ...sc.preset } : undefined,
    })),
  };
}
