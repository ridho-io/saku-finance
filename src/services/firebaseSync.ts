import {
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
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
import {
  expandPinnedBadges,
  sanitizeAssetDoc,
  sanitizeDebtDoc,
  sanitizeFirestoreId,
  sanitizeGoalDoc,
  sanitizePrivateProfileDoc,
  sanitizeRecurringDoc,
  sanitizeShortcutDoc,
  sanitizeTransactionDoc,
  sanitizeUserAccountDoc,
  sanitizeWalletDoc,
} from '../utils/firestoreValidation';
import type { DailyStreakState } from '../utils/streakTracker';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface CloudFinanceSnapshot {
  profile: UserProfile;
  streakState: DailyStreakState;
  monthlyBudget: number;
  settings: Partial<AppSettings>;
  categoryBudgets: Record<string, number>;
  wallets: Wallet[];
  transactions: Transaction[];
  recurringItems: RecurringItem[];
  savingsGoals: SavingsGoal[];
  debts: DebtRecord[];
  assets: AssetItem[];
  shortcuts: HomeShortcut[];
}

export interface LocalSeedPayload {
  profile: UserProfile;
  streakState: DailyStreakState;
  monthlyBudget: number;
  settings: AppSettings;
  categoryBudgets: Record<string, number>;
  wallets: Wallet[];
  transactions: Transaction[];
  recurringItems: RecurringItem[];
  savingsGoals: SavingsGoal[];
  debts: DebtRecord[];
  assets: AssetItem[];
  shortcuts: HomeShortcut[];
}

export interface CloudSyncIndex {
  userAccountJson: string;
  privateProfileJson: string;
  wallets: Record<string, string>;
  transactions: Record<string, string>;
  recurring: Record<string, string>;
  goals: Record<string, string>;
  debts: Record<string, string>;
  assets: Record<string, string>;
  shortcuts: Record<string, string>;
}

export function createEmptyCloudSyncIndex(): CloudSyncIndex {
  return {
    userAccountJson: '',
    privateProfileJson: '',
    wallets: {},
    transactions: {},
    recurring: {},
    goals: {},
    debts: {},
    assets: {},
    shortcuts: {},
  };
}

export function subscribeAuthState(
  callback: (user: User | null) => void
): Unsubscribe {
  void getRedirectResult(auth).catch(() => null);
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGooglePopup(): Promise<User> {
  await setPersistence(auth, browserLocalPersistence).catch(() => undefined);
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function mapDocToWallet(raw: Record<string, unknown>): Wallet {
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? 'Dompet'),
    shortName: String(raw.shortName ?? 'Dompet'),
    type: (raw.type as Wallet['type']) ?? 'bank',
    balance: Number(raw.balance ?? 0),
    accentColor: String(raw.accentColor ?? '#22C55E'),
    cardGradient: String(raw.cardGradient ?? ''),
    textColor: raw.textColor === 'dark' ? 'dark' : 'light',
    emoji: String(raw.emoji ?? 'card'),
    monthlyIn: Number(raw.monthlyIn ?? 0),
    monthlyOut: Number(raw.monthlyOut ?? 0),
    cardNumberLast4: raw.cardNumberLast4 ? String(raw.cardNumberLast4) : undefined,
    cardDesign: raw.cardDesign ? (String(raw.cardDesign) as Wallet['cardDesign']) : undefined,
    cardCustom:
      raw.cardCustom && typeof raw.cardCustom === 'object'
        ? (raw.cardCustom as Wallet['cardCustom'])
        : undefined,
    creditLimit:
      typeof raw.creditLimit === 'number' && Number.isFinite(raw.creditLimit)
        ? raw.creditLimit
        : undefined,
    statementDay:
      typeof raw.statementDay === 'number' && Number.isFinite(raw.statementDay)
        ? raw.statementDay
        : undefined,
    dueDay:
      typeof raw.dueDay === 'number' && Number.isFinite(raw.dueDay)
        ? raw.dueDay
        : undefined,
  };
}

function mapDocToTransaction(raw: Record<string, unknown>): Transaction {
  return {
    id: String(raw.id ?? ''),
    title: String(raw.title ?? 'Transaksi'),
    amount: Number(raw.amount ?? 0),
    type: (raw.type as Transaction['type']) ?? 'expense',
    categoryId: String(raw.categoryId ?? 'food'),
    categoryLabel: String(raw.categoryLabel ?? 'Makanan'),
    categoryEmoji: String(raw.categoryEmoji ?? 'cash'),
    walletId: String(raw.walletId ?? ''),
    walletName: String(raw.walletName ?? ''),
    walletColor: String(raw.walletColor ?? '#22C55E'),
    toWalletId: raw.toWalletId ? String(raw.toWalletId) : undefined,
    toWalletName: raw.toWalletName ? String(raw.toWalletName) : undefined,
    dateISO: String(raw.dateISO ?? ''),
    note: raw.note ? String(raw.note) : undefined,
    includeInReport: raw.includeInReport !== false,
  };
}

function mapDocToRecurring(raw: Record<string, unknown>): RecurringItem {
  return {
    id: String(raw.id ?? ''),
    title: String(raw.title ?? ''),
    amount: Number(raw.amount ?? 0),
    type: raw.type === 'income' ? 'income' : 'expense',
    cycle: (raw.cycle as RecurringItem['cycle']) ?? 'Bulanan',
    nextDueDateISO: String(raw.nextDueDateISO ?? ''),
    categoryId: String(raw.categoryId ?? 'bills'),
    walletId: String(raw.walletId ?? ''),
    emoji: String(raw.emoji ?? 'repeat'),
    isActive: raw.isActive !== false,
    autoLog: Boolean(raw.autoLog),
    cardColor: raw.cardColor ? String(raw.cardColor) : undefined,
    kindTag: raw.kindTag ? (String(raw.kindTag) as RecurringItem['kindTag']) : undefined,
    totalInstallments:
      typeof raw.totalInstallments === 'number' ? raw.totalInstallments : undefined,
    paidInstallments:
      typeof raw.paidInstallments === 'number' ? raw.paidInstallments : undefined,
    note: raw.note ? String(raw.note) : undefined,
    historyDates: Array.isArray(raw.historyDates)
      ? (raw.historyDates as string[])
      : undefined,
  };
}

function mapDocToGoal(raw: Record<string, unknown>): SavingsGoal {
  return {
    id: String(raw.id ?? ''),
    title: String(raw.title ?? ''),
    emoji: String(raw.emoji ?? 'target'),
    targetAmount: Number(raw.targetAmount ?? 0),
    currentAmount: Number(raw.currentAmount ?? 0),
    deadlineLabel: String(raw.deadlineLabel ?? ''),
    accentColor: String(raw.accentColor ?? '#D2FC2B'),
  };
}

function mapDocToDebt(raw: Record<string, unknown>): DebtRecord {
  return {
    id: String(raw.id ?? ''),
    person: String(raw.person ?? ''),
    kind: raw.kind === 'piutang' ? 'piutang' : 'hutang',
    amount: Number(raw.amount ?? 0),
    dueDateLabel: String(raw.dueDateLabel ?? ''),
    note: raw.note ? String(raw.note) : undefined,
    isSettled: Boolean(raw.isSettled),
  };
}

function mapDocToAsset(raw: Record<string, unknown>): AssetItem {
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? ''),
    category: (raw.category as AssetItem['category']) ?? 'investment',
    emoji: String(raw.emoji ?? 'gem'),
    purchaseValue: Number(raw.purchaseValue ?? 0),
    currentValue: Number(raw.currentValue ?? 0),
    acquiredDateISO: raw.acquiredDateISO ? String(raw.acquiredDateISO) : undefined,
    quantityLabel: raw.quantityLabel ? String(raw.quantityLabel) : undefined,
    note: raw.note ? String(raw.note) : undefined,
  };
}

function mapDocToShortcut(raw: Record<string, unknown>): HomeShortcut {
  return {
    id: String(raw.id ?? ''),
    label: String(raw.label ?? ''),
    emoji: String(raw.emoji ?? 'zap'),
    action: (raw.action as HomeShortcut['action']) ?? 'open_income',
    preset:
      raw.preset && typeof raw.preset === 'object'
        ? (raw.preset as HomeShortcut['preset'])
        : undefined,
    isCustom: Boolean(raw.isCustom),
  };
}

async function listUserSubcollection<T>(
  uid: string,
  subcollectionName: string,
  maxDocs: number,
  mapper: (raw: Record<string, unknown>) => T
): Promise<T[]> {
  const path = `users/${uid}/${subcollectionName}`;
  try {
    const q = query(
      collection(db, 'users', uid, subcollectionName),
      where('ownerId', '==', uid),
      limit(maxDocs)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapper(d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function inspectUserCloudAccount(
  user: User,
  fallbackSeed: LocalSeedPayload
): Promise<{
  exists: boolean;
  snapshot: CloudFinanceSnapshot | null;
  syncIndex: CloudSyncIndex | null;
}> {
  const uid = user.uid;
  const userDocPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/profile`;

  const [
    userSnap,
    privateSnap,
    wallets,
    transactions,
    recurringItems,
    savingsGoals,
    debts,
    assets,
    shortcuts,
  ] = await Promise.all([
    getDoc(doc(db, 'users', uid)).catch((error) =>
      handleFirestoreError(error, OperationType.GET, userDocPath)
    ),
    getDoc(doc(db, 'users', uid, 'private', 'profile')).catch((error) =>
      handleFirestoreError(error, OperationType.GET, privatePath)
    ),
    listUserSubcollection(uid, 'wallets', 100, mapDocToWallet),
    listUserSubcollection(uid, 'transactions', 400, mapDocToTransaction),
    listUserSubcollection(uid, 'recurring', 100, mapDocToRecurring),
    listUserSubcollection(uid, 'goals', 100, mapDocToGoal),
    listUserSubcollection(uid, 'debts', 100, mapDocToDebt),
    listUserSubcollection(uid, 'assets', 100, mapDocToAsset),
    listUserSubcollection(uid, 'shortcuts', 60, mapDocToShortcut),
  ]);

  if (!userSnap.exists()) {
    return { exists: false, snapshot: null, syncIndex: null };
  }

  const userData = userSnap.data() as Record<string, unknown>;
  const privData = (privateSnap.exists() ? privateSnap.data() : {}) as Record<string, unknown>;

  const profile: UserProfile = {
    name: String(userData.displayName ?? user.displayName ?? fallbackSeed.profile.name),
    email: String(privData.email ?? user.email ?? fallbackSeed.profile.email),
    avatarInitial: String(
      userData.avatarInitial ??
        (String(userData.displayName ?? user.displayName ?? 'S').charAt(0).toUpperCase() || 'S')
    ),
    longestStreak: Number(userData.longestStreak ?? fallbackSeed.profile.longestStreak),
    pinnedBadges: expandPinnedBadges(userData.pinnedBadges),
  };

  const streakState: DailyStreakState = {
    streakDays: Math.max(1, Number(userData.streakDays ?? 1)),
    lastStreakDateYMD:
      typeof userData.lastStreakDateYMD === 'string' && userData.lastStreakDateYMD
        ? userData.lastStreakDateYMD
        : null,
  };

  const monthlyBudget = Number(userData.monthlyBudget ?? fallbackSeed.monthlyBudget);
  const settings =
    privData.settings && typeof privData.settings === 'object'
      ? (privData.settings as Partial<AppSettings>)
      : {};
  const categoryBudgets =
    privData.categoryBudgets && typeof privData.categoryBudgets === 'object'
      ? (privData.categoryBudgets as Record<string, number>)
      : {};

  const sortedTransactions = [...transactions].sort((a, b) =>
    b.dateISO.localeCompare(a.dateISO)
  );

  const snapshot: CloudFinanceSnapshot = {
    profile,
    streakState,
    monthlyBudget,
    settings,
    categoryBudgets,
    wallets: wallets.length > 0 ? wallets : fallbackSeed.wallets,
    transactions: sortedTransactions,
    recurringItems,
    savingsGoals,
    debts,
    assets,
    shortcuts: shortcuts.length > 0 ? shortcuts : fallbackSeed.shortcuts,
  };

  const syncIndex = buildSyncIndexFromState(uid, {
    ...fallbackSeed,
    ...snapshot,
    settings: { ...fallbackSeed.settings, ...settings },
    categoryBudgets: { ...fallbackSeed.categoryBudgets, ...categoryBudgets },
  });

  return { exists: true, snapshot, syncIndex };
}

export async function seedUserCloudAccount(
  user: User,
  localSeed: LocalSeedPayload
): Promise<{
  snapshot: CloudFinanceSnapshot;
  syncIndex: CloudSyncIndex;
}> {
  const uid = user.uid;
  const userDocPath = `users/${uid}`;
  const cleanLocalName =
    localSeed.profile.name && localSeed.profile.name !== 'Pengguna Saku'
      ? localSeed.profile.name
      : (user.displayName ?? '').trim() || 'Pengguna Saku';
  const mergedProfile: UserProfile = {
    ...localSeed.profile,
    name: cleanLocalName,
    email: user.email || localSeed.profile.email,
    avatarInitial: cleanLocalName.charAt(0).toUpperCase() || 'S',
  };

  const accountDoc = sanitizeUserAccountDoc({
    ownerId: uid,
    profile: mergedProfile,
    streakDays: localSeed.streakState.streakDays,
    lastStreakDateYMD: localSeed.streakState.lastStreakDateYMD,
    monthlyBudget: localSeed.monthlyBudget,
  });

  const privateDoc = sanitizePrivateProfileDoc({
    ownerId: uid,
    email: mergedProfile.email,
    settings: localSeed.settings,
    categoryBudgets: localSeed.categoryBudgets,
  });

  const parentBatch = writeBatch(db);
  parentBatch.set(doc(db, 'users', uid), {
    ...accountDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  parentBatch.set(doc(db, 'users', uid, 'private', 'profile'), {
    ...privateDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await parentBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userDocPath);
  }

  const seeded = await writeAllSubcollectionsInBatches(uid, localSeed);

  const seededSnapshot: CloudFinanceSnapshot = {
    profile: mergedProfile,
    streakState: localSeed.streakState,
    monthlyBudget: localSeed.monthlyBudget,
    settings: localSeed.settings,
    categoryBudgets: localSeed.categoryBudgets,
    wallets: seeded.wallets,
    transactions: seeded.transactions,
    recurringItems: seeded.recurringItems,
    savingsGoals: seeded.savingsGoals,
    debts: seeded.debts,
    assets: seeded.assets,
    shortcuts: seeded.shortcuts,
  };

  const syncIndex = buildSyncIndexFromState(uid, {
    ...localSeed,
    ...seededSnapshot,
    settings: localSeed.settings,
  });

  return {
    snapshot: seededSnapshot,
    syncIndex,
  };
}

async function writeAllSubcollectionsInBatches(
  uid: string,
  payload: LocalSeedPayload
): Promise<{
  wallets: Wallet[];
  transactions: Transaction[];
  recurringItems: RecurringItem[];
  savingsGoals: SavingsGoal[];
  debts: DebtRecord[];
  assets: AssetItem[];
  shortcuts: HomeShortcut[];
}> {
  const walletsToWrite = payload.wallets.slice(0, 100);
  const txsToWrite = payload.transactions.slice(0, 400);
  const recToWrite = payload.recurringItems.slice(0, 100);
  const goalsToWrite = payload.savingsGoals.slice(0, 100);
  const debtsToWrite = payload.debts.slice(0, 100);
  const assetsToWrite = payload.assets.slice(0, 100);
  const shortcutsToWrite = payload.shortcuts.slice(0, 60);

  const ops: Array<{
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
  }> = [];

  for (const w of walletsToWrite) {
    const clean = sanitizeWalletDoc(uid, w);
    ops.push({
      ref: doc(db, 'users', uid, 'wallets', clean.id),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  }
  for (const tx of txsToWrite) {
    const clean = sanitizeTransactionDoc(uid, tx);
    ops.push({
      ref: doc(db, 'users', uid, 'transactions', clean.id),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  }
  for (const item of recToWrite) {
    const clean = sanitizeRecurringDoc(uid, item);
    ops.push({
      ref: doc(db, 'users', uid, 'recurring', clean.id),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  }
  for (const goal of goalsToWrite) {
    const clean = sanitizeGoalDoc(uid, goal);
    ops.push({
      ref: doc(db, 'users', uid, 'goals', clean.id),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  }
  for (const debt of debtsToWrite) {
    const clean = sanitizeDebtDoc(uid, debt);
    ops.push({
      ref: doc(db, 'users', uid, 'debts', clean.id),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  }
  for (const asset of assetsToWrite) {
    const clean = sanitizeAssetDoc(uid, asset);
    ops.push({
      ref: doc(db, 'users', uid, 'assets', clean.id),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  }
  for (const sc of shortcutsToWrite) {
    const clean = sanitizeShortcutDoc(uid, sc);
    ops.push({
      ref: doc(db, 'users', uid, 'shortcuts', clean.id),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
    });
  }

  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }

  return {
    wallets: walletsToWrite,
    transactions: txsToWrite,
    recurringItems: recToWrite,
    savingsGoals: goalsToWrite,
    debts: debtsToWrite,
    assets: assetsToWrite,
    shortcuts: shortcutsToWrite,
  };
}

export async function hydrateOrSeedUserCloudData(
  user: User,
  localSeed: LocalSeedPayload
): Promise<{
  isFirstCloudLogin: boolean;
  snapshot: CloudFinanceSnapshot;
  syncIndex: CloudSyncIndex;
}> {
  const inspected = await inspectUserCloudAccount(user, localSeed);
  if (inspected.exists && inspected.snapshot && inspected.syncIndex) {
    return {
      isFirstCloudLogin: false,
      snapshot: inspected.snapshot,
      syncIndex: inspected.syncIndex,
    };
  }
  const seeded = await seedUserCloudAccount(user, localSeed);
  return {
    isFirstCloudLogin: true,
    snapshot: seeded.snapshot,
    syncIndex: seeded.syncIndex,
  };
}

export function buildSyncIndexFromState(uid: string, state: LocalSeedPayload): CloudSyncIndex {
  const index = createEmptyCloudSyncIndex();
  index.userAccountJson = JSON.stringify(
    sanitizeUserAccountDoc({
      ownerId: uid,
      profile: state.profile,
      streakDays: state.streakState.streakDays,
      lastStreakDateYMD: state.streakState.lastStreakDateYMD,
      monthlyBudget: state.monthlyBudget,
    })
  );
  index.privateProfileJson = JSON.stringify(
    sanitizePrivateProfileDoc({
      ownerId: uid,
      email: state.profile.email,
      settings: state.settings,
      categoryBudgets: state.categoryBudgets,
    })
  );
  for (const w of state.wallets) {
    const clean = sanitizeWalletDoc(uid, w);
    index.wallets[clean.id] = JSON.stringify(clean);
  }
  for (const tx of state.transactions) {
    const clean = sanitizeTransactionDoc(uid, tx);
    index.transactions[clean.id] = JSON.stringify(clean);
  }
  for (const r of state.recurringItems) {
    const clean = sanitizeRecurringDoc(uid, r);
    index.recurring[clean.id] = JSON.stringify(clean);
  }
  for (const g of state.savingsGoals) {
    const clean = sanitizeGoalDoc(uid, g);
    index.goals[clean.id] = JSON.stringify(clean);
  }
  for (const d of state.debts) {
    const clean = sanitizeDebtDoc(uid, d);
    index.debts[clean.id] = JSON.stringify(clean);
  }
  for (const a of state.assets) {
    const clean = sanitizeAssetDoc(uid, a);
    index.assets[clean.id] = JSON.stringify(clean);
  }
  for (const sc of state.shortcuts) {
    const clean = sanitizeShortcutDoc(uid, sc);
    index.shortcuts[clean.id] = JSON.stringify(clean);
  }
  return index;
}

export interface LiveCloudCallbacks {
  onAccountUpdate: (data: {
    displayName: string;
    avatarInitial: string;
    longestStreak: number;
    streakDays: number;
    lastStreakDateYMD: string | null;
    monthlyBudget: number;
    pinnedBadges: [string | null, string | null, string | null];
    json: string;
  }) => void;
  onPrivateProfileUpdate: (data: {
    email: string;
    settings: Partial<AppSettings>;
    categoryBudgets: Record<string, number>;
    json: string;
  }) => void;
  onWalletsUpdate: (items: Wallet[], map: Record<string, string>) => void;
  onTransactionsUpdate: (items: Transaction[], map: Record<string, string>) => void;
  onRecurringUpdate: (items: RecurringItem[], map: Record<string, string>) => void;
  onGoalsUpdate: (items: SavingsGoal[], map: Record<string, string>) => void;
  onDebtsUpdate: (items: DebtRecord[], map: Record<string, string>) => void;
  onAssetsUpdate: (items: AssetItem[], map: Record<string, string>) => void;
  onShortcutsUpdate: (items: HomeShortcut[], map: Record<string, string>) => void;
}

export function subscribeUserCloudState(
  uid: string,
  callbacks: LiveCloudCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const d = snap.data() as Record<string, unknown>;
        const profilePatch: UserProfile = {
          name: String(d.displayName ?? 'Pengguna Saku'),
          email: '',
          avatarInitial: String(d.avatarInitial ?? 'S'),
          longestStreak: Number(d.longestStreak ?? 1),
          pinnedBadges: expandPinnedBadges(d.pinnedBadges),
        };
        const streakDays = Math.max(1, Number(d.streakDays ?? 1));
        const lastStreakDateYMD =
          typeof d.lastStreakDateYMD === 'string' && d.lastStreakDateYMD
            ? d.lastStreakDateYMD
            : null;
        const monthlyBudget = Number(d.monthlyBudget ?? 0);
        const cleanJson = JSON.stringify(
          sanitizeUserAccountDoc({
            ownerId: uid,
            profile: profilePatch,
            streakDays,
            lastStreakDateYMD,
            monthlyBudget,
          })
        );
        callbacks.onAccountUpdate({
          displayName: profilePatch.name,
          avatarInitial: profilePatch.avatarInitial,
          longestStreak: profilePatch.longestStreak,
          streakDays,
          lastStreakDateYMD,
          monthlyBudget,
          pinnedBadges: profilePatch.pinnedBadges,
          json: cleanJson,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'private', 'profile'),
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const d = snap.data() as Record<string, unknown>;
        const email = String(d.email ?? '');
        const settings =
          d.settings && typeof d.settings === 'object' ? (d.settings as Partial<AppSettings>) : {};
        const categoryBudgets =
          d.categoryBudgets && typeof d.categoryBudgets === 'object'
            ? (d.categoryBudgets as Record<string, number>)
            : {};
        callbacks.onPrivateProfileUpdate({
          email,
          settings,
          categoryBudgets,
          json: JSON.stringify({
            ownerId: sanitizeFirestoreId(uid, 'user'),
            email,
            settings,
            categoryBudgets,
          }),
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}/private/profile`);
      }
    )
  );

  const watchSub = <T extends { id: string }>(
    subName: string,
    maxDocs: number,
    mapper: (raw: Record<string, unknown>) => T,
    sanitizer: (uidArg: string, item: T) => unknown,
    onItems: (items: T[], map: Record<string, string>) => void,
    sortItems?: (items: T[]) => T[]
  ) => {
    const q = query(
      collection(db, 'users', uid, subName),
      where('ownerId', '==', uid),
      limit(maxDocs)
    );
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          if (snap.metadata.hasPendingWrites) return;
          const mapped = snap.docs.map((docSnap) =>
            mapper(docSnap.data() as Record<string, unknown>)
          );
          const finalItems = sortItems ? sortItems(mapped) : mapped;
          const map: Record<string, string> = {};
          for (const item of finalItems) {
            const clean = sanitizer(uid, item);
            map[sanitizeFirestoreId(item.id, subName)] = JSON.stringify(clean);
          }
          onItems(finalItems, map);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, `users/${uid}/${subName}`);
        }
      )
    );
  };

  watchSub('wallets', 100, mapDocToWallet, sanitizeWalletDoc, callbacks.onWalletsUpdate);
  watchSub(
    'transactions',
    400,
    mapDocToTransaction,
    sanitizeTransactionDoc,
    callbacks.onTransactionsUpdate,
    (items) => [...items].sort((a, b) => b.dateISO.localeCompare(a.dateISO))
  );
  watchSub('recurring', 100, mapDocToRecurring, sanitizeRecurringDoc, callbacks.onRecurringUpdate);
  watchSub('goals', 100, mapDocToGoal, sanitizeGoalDoc, callbacks.onGoalsUpdate);
  watchSub('debts', 100, mapDocToDebt, sanitizeDebtDoc, callbacks.onDebtsUpdate);
  watchSub('assets', 100, mapDocToAsset, sanitizeAssetDoc, callbacks.onAssetsUpdate);
  watchSub('shortcuts', 60, mapDocToShortcut, sanitizeShortcutDoc, callbacks.onShortcutsUpdate);

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

function stripImmutableFields(
  obj: Record<string, unknown>,
  prevJson: string | undefined,
  optionalKeysToDeleteWhenAbsent: string[] = []
): Record<string, unknown> {
  const updatePayload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'ownerId' || k === 'id') continue;
    updatePayload[k] = v;
  }
  if (prevJson) {
    try {
      const prev = JSON.parse(prevJson) as Record<string, unknown>;
      for (const optKey of optionalKeysToDeleteWhenAbsent) {
        if (optKey in prev && !(optKey in obj)) {
          updatePayload[optKey] = deleteField();
        }
      }
    } catch {
      // ignore parse failure
    }
  }
  updatePayload.updatedAt = serverTimestamp();
  return updatePayload;
}

async function syncCollectionDiff<T extends { id: string }>(params: {
  uid: string;
  subName: string;
  items: T[];
  prevMap: Record<string, string>;
  sanitizer: (uidArg: string, item: T) => Record<string, unknown>;
  optionalKeysToDeleteWhenAbsent?: string[];
}): Promise<Record<string, string>> {
  const nextMap: Record<string, string> = {};
  const tasks: Promise<void>[] = [];

  for (const item of params.items) {
    const clean = params.sanitizer(params.uid, item);
    const id = String(clean.id);
    const json = JSON.stringify(clean);
    nextMap[id] = json;

    const prevJson = params.prevMap[id];
    if (prevJson === json) continue;

    const docPath = `users/${params.uid}/${params.subName}/${id}`;
    const docRef = doc(db, 'users', params.uid, params.subName, id);

    if (!prevJson) {
      tasks.push(
        setDoc(docRef, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, docPath))
      );
    } else {
      const updatePayload = stripImmutableFields(
        clean,
        prevJson,
        params.optionalKeysToDeleteWhenAbsent
      );
      tasks.push(
        updateDoc(docRef, updatePayload).catch((err) =>
          handleFirestoreError(err, OperationType.UPDATE, docPath)
        )
      );
    }
  }

  for (const prevId of Object.keys(params.prevMap)) {
    if (!(prevId in nextMap)) {
      const docPath = `users/${params.uid}/${params.subName}/${prevId}`;
      const docRef = doc(db, 'users', params.uid, params.subName, prevId);
      tasks.push(
        deleteDoc(docRef).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, docPath)
        )
      );
    }
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
  return nextMap;
}

export async function syncLocalChangesToCloud(
  uid: string,
  state: LocalSeedPayload,
  syncIndex: CloudSyncIndex
): Promise<CloudSyncIndex> {
  const nextIndex: CloudSyncIndex = {
    ...syncIndex,
    wallets: { ...syncIndex.wallets },
    transactions: { ...syncIndex.transactions },
    recurring: { ...syncIndex.recurring },
    goals: { ...syncIndex.goals },
    debts: { ...syncIndex.debts },
    assets: { ...syncIndex.assets },
    shortcuts: { ...syncIndex.shortcuts },
  };

  const tasks: Promise<void>[] = [];

  const accountClean = sanitizeUserAccountDoc({
    ownerId: uid,
    profile: state.profile,
    streakDays: state.streakState.streakDays,
    lastStreakDateYMD: state.streakState.lastStreakDateYMD,
    monthlyBudget: state.monthlyBudget,
  });
  const accountJson = JSON.stringify(accountClean);
  if (accountJson !== syncIndex.userAccountJson) {
    nextIndex.userAccountJson = accountJson;
    const accountPath = `users/${uid}`;
    const payload = stripImmutableFields(accountClean as unknown as Record<string, unknown>, syncIndex.userAccountJson);
    tasks.push(
      updateDoc(doc(db, 'users', uid), payload).catch((err) =>
        handleFirestoreError(err, OperationType.UPDATE, accountPath)
      )
    );
  }

  const privateClean = sanitizePrivateProfileDoc({
    ownerId: uid,
    email: state.profile.email,
    settings: state.settings,
    categoryBudgets: state.categoryBudgets,
  });
  const privateJson = JSON.stringify(privateClean);
  if (privateJson !== syncIndex.privateProfileJson) {
    nextIndex.privateProfileJson = privateJson;
    const privatePath = `users/${uid}/private/profile`;
    const payload = stripImmutableFields(privateClean as unknown as Record<string, unknown>, syncIndex.privateProfileJson);
    tasks.push(
      updateDoc(doc(db, 'users', uid, 'private', 'profile'), payload).catch((err) =>
        handleFirestoreError(err, OperationType.UPDATE, privatePath)
      )
    );
  }

  const [
    nextWallets,
    nextTxs,
    nextRecurring,
    nextGoals,
    nextDebts,
    nextAssets,
    nextShortcuts,
  ] = await Promise.all([
    syncCollectionDiff({
      uid,
      subName: 'wallets',
      items: state.wallets,
      prevMap: syncIndex.wallets,
      sanitizer: (u, item) => sanitizeWalletDoc(u, item) as unknown as Record<string, unknown>,
      optionalKeysToDeleteWhenAbsent: ['cardCustom', 'creditLimit', 'statementDay', 'dueDay'],
    }),
    syncCollectionDiff({
      uid,
      subName: 'transactions',
      items: state.transactions,
      prevMap: syncIndex.transactions,
      sanitizer: (u, item) => sanitizeTransactionDoc(u, item) as unknown as Record<string, unknown>,
    }),
    syncCollectionDiff({
      uid,
      subName: 'recurring',
      items: state.recurringItems,
      prevMap: syncIndex.recurring,
      sanitizer: (u, item) => sanitizeRecurringDoc(u, item) as unknown as Record<string, unknown>,
      optionalKeysToDeleteWhenAbsent: ['totalInstallments', 'paidInstallments'],
    }),
    syncCollectionDiff({
      uid,
      subName: 'goals',
      items: state.savingsGoals,
      prevMap: syncIndex.goals,
      sanitizer: (u, item) => sanitizeGoalDoc(u, item) as unknown as Record<string, unknown>,
    }),
    syncCollectionDiff({
      uid,
      subName: 'debts',
      items: state.debts,
      prevMap: syncIndex.debts,
      sanitizer: (u, item) => sanitizeDebtDoc(u, item) as unknown as Record<string, unknown>,
    }),
    syncCollectionDiff({
      uid,
      subName: 'assets',
      items: state.assets,
      prevMap: syncIndex.assets,
      sanitizer: (u, item) => sanitizeAssetDoc(u, item) as unknown as Record<string, unknown>,
    }),
    syncCollectionDiff({
      uid,
      subName: 'shortcuts',
      items: state.shortcuts,
      prevMap: syncIndex.shortcuts,
      sanitizer: (u, item) => sanitizeShortcutDoc(u, item) as unknown as Record<string, unknown>,
      optionalKeysToDeleteWhenAbsent: ['preset'],
    }),
    ...tasks.map(async (p) => {
      await p;
      return undefined;
    }),
  ]);

  nextIndex.wallets = nextWallets;
  nextIndex.transactions = nextTxs;
  nextIndex.recurring = nextRecurring;
  nextIndex.goals = nextGoals;
  nextIndex.debts = nextDebts;
  nextIndex.assets = nextAssets;
  nextIndex.shortcuts = nextShortcuts;

  return nextIndex;
}

export async function resetUserCloudAccount(
  uid: string,
  cleanSeed: LocalSeedPayload
): Promise<{
  snapshot: CloudFinanceSnapshot;
  syncIndex: CloudSyncIndex;
}> {
  const subcollections = [
    'wallets',
    'transactions',
    'recurring',
    'goals',
    'debts',
    'assets',
    'shortcuts',
  ] as const;

  const docRefsToDelete = [] as Array<ReturnType<typeof doc>>;
  for (const subName of subcollections) {
    const path = `users/${uid}/${subName}`;
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, subName), where('ownerId', '==', uid))
      );
      for (const d of snap.docs) {
        docRefsToDelete.push(d.ref);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  // Delete all subcollection docs in batches of <= 400
  const CHUNK_SIZE = 400;
  for (let i = 0; i < docRefsToDelete.length; i += CHUNK_SIZE) {
    const chunk = docRefsToDelete.slice(i, i + CHUNK_SIZE);
    const delBatch = writeBatch(db);
    for (const ref of chunk) {
      delBatch.delete(ref);
    }
    try {
      await delBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
    }
  }

  // Reset user profile doc, private preferences doc, and starter wallet/shortcuts atomically
  const accountClean = sanitizeUserAccountDoc({
    ownerId: uid,
    profile: cleanSeed.profile,
    streakDays: cleanSeed.streakState.streakDays,
    lastStreakDateYMD: cleanSeed.streakState.lastStreakDateYMD,
    monthlyBudget: cleanSeed.monthlyBudget,
  });

  const privateClean = sanitizePrivateProfileDoc({
    ownerId: uid,
    email: cleanSeed.profile.email,
    settings: cleanSeed.settings,
    categoryBudgets: cleanSeed.categoryBudgets,
  });

  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  const [userExistsSnap, privateExistsSnap] = await Promise.all([
    getDoc(userRef).catch((error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)),
    getDoc(privateRef).catch((error) =>
      handleFirestoreError(error, OperationType.GET, `users/${uid}/private/profile`)
    ),
  ]);

  const resetBatch = writeBatch(db);
  if (userExistsSnap.exists()) {
    resetBatch.update(
      userRef,
      stripImmutableFields(accountClean as unknown as Record<string, unknown>, undefined)
    );
  } else {
    resetBatch.set(userRef, {
      ...accountClean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (privateExistsSnap.exists()) {
    resetBatch.update(
      privateRef,
      stripImmutableFields(privateClean as unknown as Record<string, unknown>, undefined)
    );
  } else {
    resetBatch.set(privateRef, {
      ...privateClean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await resetBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  const written = await writeAllSubcollectionsInBatches(uid, cleanSeed);

  const normalizedSeed: LocalSeedPayload = {
    ...cleanSeed,
    wallets: written.wallets,
    transactions: written.transactions,
    recurringItems: written.recurringItems,
    savingsGoals: written.savingsGoals,
    debts: written.debts,
    assets: written.assets,
    shortcuts: written.shortcuts,
  };

  const snapshot: CloudFinanceSnapshot = {
    profile: normalizedSeed.profile,
    streakState: normalizedSeed.streakState,
    monthlyBudget: normalizedSeed.monthlyBudget,
    settings: normalizedSeed.settings,
    categoryBudgets: normalizedSeed.categoryBudgets,
    wallets: normalizedSeed.wallets,
    transactions: normalizedSeed.transactions,
    recurringItems: normalizedSeed.recurringItems,
    savingsGoals: normalizedSeed.savingsGoals,
    debts: normalizedSeed.debts,
    assets: normalizedSeed.assets,
    shortcuts: normalizedSeed.shortcuts,
  };

  const syncIndex = buildSyncIndexFromState(uid, normalizedSeed);

  return { snapshot, syncIndex };
}
