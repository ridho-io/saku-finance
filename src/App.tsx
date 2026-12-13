import { Download, Nfc, Plus, Sparkles } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { FloatingNav } from './components/layout/FloatingNav';
import { HeaderBar } from './components/layout/HeaderBar';
import {
  WalletTransitionStage,
  type WalletTransitionStageHandle,
} from './components/layout/WalletTransitionStage';
import {
  AnalyticsSkeleton,
  AuthScreenSkeleton,
  HomeDashboardSkeleton,
  MoreHubSkeleton,
  ScreenListSkeleton,
} from './components/shared/AppSkeletons';
import { OfflineIndicator } from './components/shared/OfflineIndicator';
import { StreakCelebrationBanner } from './components/shared/StreakCelebrationBanner';
import { SubtleTopBackdrop } from './components/shared/SubtleAccentMotif';
import { TopActionToast } from './components/shared/TopActionToast';
import { useMountOnOpen } from './hooks/useMountOnOpen';
import { usePrototypeFinance, type WalletFormInput } from './hooks/usePrototypeFinance';
import { pickDefaultPaymentSourceWallet } from './utils/creditCard';
import {
  exportTextDocument,
  isAndroidCapacitorRuntime,
  SakuNotifCapture,
  syncNativeAndroidWidget,
  type NativeCapturedNotificationItem,
} from './services/nativeAndroidBridge';
import {
  hideNativeSplash,
  registerAndroidBackHandler,
  registerNativeLaunchAndDeepLinks,
  syncNativeSystemBars,
} from './services/nativeShell';

const AccountBindModal = lazy(() =>
  import('./components/modals/AccountBindModal').then((m) => ({
    default: m.AccountBindModal,
  }))
);
const EmptyAccountSetupModal = lazy(() =>
  import('./components/modals/EmptyAccountSetupModal').then((m) => ({
    default: m.EmptyAccountSetupModal,
  }))
);
const BiometricLockScreen = lazy(() =>
  import('./components/auth/BiometricLockScreen').then((m) => ({
    default: m.BiometricLockScreen,
  }))
);
const LoginScreen = lazy(() =>
  import('./components/auth/LoginScreen').then((m) => ({
    default: m.LoginScreen,
  }))
);
const OnboardingScreen = lazy(() =>
  import('./components/onboarding/OnboardingScreen').then((m) => ({
    default: m.OnboardingScreen,
  }))
);
const AnalyticsView = lazy(() =>
  import('./components/views/AnalyticsView').then((m) => ({
    default: m.AnalyticsView,
  }))
);
const MoreView = lazy(() =>
  import('./components/views/MoreView').then((m) => ({
    default: m.MoreView,
  }))
);
const EmoneyScanModal = lazy(() =>
  import('./components/modals/EmoneyScanModal').then((m) => ({
    default: m.EmoneyScanModal,
  }))
);
const NotificationCaptureModal = lazy(() =>
  import('./components/modals/NotificationCaptureModal').then((m) => ({
    default: m.NotificationCaptureModal,
  }))
);
const NotificationSettingsModal = lazy(() =>
  import('./components/modals/NotificationSettingsModal').then((m) => ({
    default: m.NotificationSettingsModal,
  }))
);
const NotificationsInboxModal = lazy(() =>
  import('./components/modals/NotificationsInboxModal').then((m) => ({
    default: m.NotificationsInboxModal,
  }))
);
const SavvyChatModal = lazy(() =>
  import('./components/modals/SavvyChatModal').then((m) => ({
    default: m.SavvyChatModal,
  }))
);
const ShareReportModal = lazy(() =>
  import('./components/modals/ShareReportModal').then((m) => ({
    default: m.ShareReportModal,
  }))
);
const ShortcutManagerModal = lazy(() =>
  import('./components/modals/ShortcutManagerModal').then((m) => ({
    default: m.ShortcutManagerModal,
  }))
);
const StreakModal = lazy(() =>
  import('./components/modals/StreakModal').then((m) => ({
    default: m.StreakModal,
  }))
);
const TransactionDetailModal = lazy(() =>
  import('./components/modals/TransactionDetailModal').then((m) => ({
    default: m.TransactionDetailModal,
  }))
);
const TransactionFormModal = lazy(() =>
  import('./components/modals/TransactionFormModal').then((m) => ({
    default: m.TransactionFormModal,
  }))
);
const WalletFormModal = lazy(() =>
  import('./components/modals/WalletFormModal').then((m) => ({
    default: m.WalletFormModal,
  }))
);
const SplitBillModal = lazy(() =>
  import('./components/modals/SplitBillModal').then((m) => ({
    default: m.SplitBillModal,
  }))
);
const WidgetsModal = lazy(() =>
  import('./components/modals/WidgetsModal').then((m) => ({
    default: m.WidgetsModal,
  }))
);
import type { SplitBillPrefill } from './components/modals/SplitBillModal';
import type { WidgetId } from './utils/widgets';
import {
  buildAppNotifications,
  type AppNotificationTarget,
} from './utils/notificationsInbox';
import {
  buildSavvyContextPayload,
  type AppNavigationAction,
  type ParsedTransactionDraft,
} from './utils/aiDraftParser';
import {
  buildHistoricalMonthsFromTransactions,
  computeSmartBudgetForecast,
} from './utils/budgetForecast';
import type {
  HomeShortcut,
  NavTab,
  Transaction,
  TransactionPrefill,
  TransactionType,
  Wallet,
} from './types/finance';
import {
  getDaysInMonth,
  getLocalCurrentMonthKey,
  getLocalNowDateTimeISO,
  getLocalNowTimeHM,
} from './utils/datePicker';
import { formatIDR } from './utils/formatters';
import { getTranslations } from './utils/i18n';
import type { SakuDeepLinkAction } from './utils/deepLinks';
import {
  loadNotificationCapturePrefs,
  parseBankNotificationText,
  saveNotificationCapturePrefs,
  type CapturedNotificationLog,
  type NotificationAppId,
} from './utils/notificationCapture';
import { getThemeSurfaceTokens } from './utils/themeSurface';
import { formatMonthKeyLabel } from './utils/transactionFilters';

export default function App() {
  const {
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
    unlockApp,
    lockAppNow,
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
    toggleBalanceHidden,
    showTicker,
    toggleTicker,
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
    cloudPhotoUrl,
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
  } = usePrototypeFinance();

  const stageRef = useRef<WalletTransitionStageHandle | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formInitialType, setFormInitialType] = useState<TransactionType>('expense');
  const [formDefaultWalletId, setFormDefaultWalletId] = useState<string>(
    wallets[0]?.id ?? 'dompet-utama'
  );
  const [formPrefill, setFormPrefill] = useState<TransactionPrefill | null>(null);
  const [formInitialAiMode, setFormInitialAiMode] = useState<'text' | 'voice' | 'scan' | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [streakOpen, setStreakOpen] = useState(false);
  const [emoneyOpen, setEmoneyOpen] = useState(false);
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [kiraOpen, setKiraOpen] = useState(false);
  const [kiraInitialPrompt, setKiraInitialPrompt] = useState<string | null>(null);
  const [shareReportOpen, setShareReportOpen] = useState(false);
  const [splitBillOpen, setSplitBillOpen] = useState(false);
  const [splitBillPrefill, setSplitBillPrefill] = useState<SplitBillPrefill | null>(null);
  const [notifInboxOpen, setNotifInboxOpen] = useState(false);
  const [notifSettingsOpen, setNotifSettingsOpen] = useState(false);
  const [notifCaptureOpen, setNotifCaptureOpen] = useState(false);
  const [notifCaptureReturnTarget, setNotifCaptureReturnTarget] = useState<'notif-settings' | null>(null);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem('saku_notif_dismissed_v1') : null;
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem('saku_notif_read_v1') : null;
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [onboardingIsReplay, setOnboardingIsReplay] = useState<boolean>(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [walletModalTab, setWalletModalTab] = useState<'info' | 'design'>('info');
  const [widgetsModalOpen, setWidgetsModalOpen] = useState(false);

  const mountTxForm = useMountOnOpen(formOpen);
  const mountTxDetail = useMountOnOpen(Boolean(selectedTx));
  const mountStreak = useMountOnOpen(streakOpen);
  const mountShareReport = useMountOnOpen(shareReportOpen);
  const mountSplitBill = useMountOnOpen(splitBillOpen);
  const mountEmoney = useMountOnOpen(emoneyOpen);
  const mountWalletForm = useMountOnOpen(walletModalOpen);
  const mountShortcutModal = useMountOnOpen(shortcutModalOpen);
  const mountKira = useMountOnOpen(kiraOpen);
  const mountNotifInbox = useMountOnOpen(notifInboxOpen);
  const mountNotifSettings = useMountOnOpen(notifSettingsOpen);
  const mountNotifCapture = useMountOnOpen(notifCaptureOpen);
  const mountWidgetsModal = useMountOnOpen(widgetsModalOpen);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefetch = () => {
      void import('./components/modals/TransactionFormModal');
      void import('./components/modals/WalletFormModal');
      void import('./components/views/AnalyticsView');
      void import('./components/views/MoreView');
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetch, { timeout: 2200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetch, 1400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !authReady) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !cloudUser && !isGuestMode) {
      enterGuestMode();
      setShowOnboarding(false);
    }
  }, [authReady, cloudUser, isGuestMode, enterGuestMode]);

  useEffect(() => {
    if (!authReady) return;
    if (!cloudUser && !isGuestMode) {
      setShowOnboarding(false);
      setOnboardingIsReplay(false);
    }
  }, [authReady, cloudUser, isGuestMode]);

  const openKira = (prompt?: string) => {
    setKiraInitialPrompt(prompt ?? null);
    setKiraOpen(true);
  };

  const openSplitBill = (prefill?: SplitBillPrefill) => {
    setSplitBillPrefill(prefill ?? null);
    setSplitBillOpen(true);
  };

  const suggestedSplitFriends = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const d of debts) {
      const clean = d.person.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        names.push(clean);
      }
    }
    return names;
  }, [debts]);

  const needsForecast = mountShareReport || mountKira;

  const smartForecast = useMemo(() => {
    if (!needsForecast) return null;
    const now = new Date();
    const monthKey = getLocalCurrentMonthKey(now);
    const currentMonthTransactions = transactions.filter((tx) => tx.dateISO.startsWith(monthKey));
    const historicalMonths = buildHistoricalMonthsFromTransactions(
      transactions,
      5,
      now,
      settings.language
    );
    return computeSmartBudgetForecast({
      summary,
      transactions: currentMonthTransactions,
      historicalMonths,
      recurringItems,
      currentDayOfMonth: now.getDate(),
      totalDaysInMonth: getDaysInMonth(now.getFullYear(), now.getMonth()),
    });
  }, [needsForecast, summary, transactions, recurringItems, settings.language]);

  const kiraContext = useMemo(
    () =>
      mountKira && smartForecast
        ? buildSavvyContextPayload({
            userName: profile.name,
            streakDays,
            todayISO: getLocalNowDateTimeISO(),
            wallets,
            transactions,
            recurringItems,
            savingsGoals,
            debts,
            monthlyIncome: summary.monthlyIncome,
            monthlyExpense: summary.monthlyExpense,
            monthlyBudget: summary.monthlyBudget,
            dailySafeSpend: summary.dailySafeSpend,
            forecast: smartForecast,
          })
        : null,
    [
      mountKira,
      profile.name,
      streakDays,
      wallets,
      transactions,
      recurringItems,
      savingsGoals,
      debts,
      summary.monthlyIncome,
      summary.monthlyExpense,
      summary.monthlyBudget,
      summary.dailySafeSpend,
      smartForecast,
    ]
  );

  const openTransactionForm = (
    type: TransactionType,
    walletId?: string,
    prefill: TransactionPrefill | null = null,
    aiMode: 'text' | 'voice' | 'scan' | null = null
  ) => {
    setEditingTx(null);
    setFormInitialType(type);
    setFormDefaultWalletId(walletId ?? selectedWalletId ?? wallets[0]?.id ?? 'dompet-utama');
    setFormPrefill(prefill);
    setFormInitialAiMode(aiMode);
    setFormOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setFormInitialType(tx.type);
    setFormDefaultWalletId(tx.walletId);
    setFormPrefill(null);
    setFormInitialAiMode(null);
    setFormOpen(true);
  };

  const handleTriggerShortcut = (shortcut: HomeShortcut) => {
    switch (shortcut.action) {
      case 'open_income':
        openTransactionForm('income');
        break;
      case 'open_ai_input':
        openTransactionForm('expense', undefined, null, 'text');
        break;
      case 'open_analytics':
        setActiveTab('analytics');
        break;
      case 'open_wallets':
        handleChangeTab('wallets');
        break;
      case 'open_budgeting':
        setMoreSection('budgeting');
        setActiveTab('more');
        break;
      case 'open_subscriptions':
        setMoreSection('subscriptions');
        setActiveTab('more');
        break;
      case 'open_targets':
        setMoreSection('targets');
        setActiveTab('more');
        break;
      case 'open_debts':
        setMoreSection('debts');
        setActiveTab('more');
        break;
      case 'open_assets':
        setMoreSection('assets');
        setActiveTab('more');
        break;
      case 'open_calendar':
        setMoreSection('calendar');
        setActiveTab('more');
        break;
      case 'open_split_bill':
        openSplitBill();
        break;
      case 'open_emoney':
        setEmoneyOpen(true);
        break;
      case 'open_savvy':
        openKira();
        break;
      case 'transaction_preset':
        openTransactionForm(
          shortcut.preset?.type ?? 'expense',
          shortcut.preset?.walletId,
          shortcut.preset ?? null
        );
        break;
    }
  };

  const handleNavigateFromKira = (action: AppNavigationAction) => {
    if (action.openEmoney) {
      setEmoneyOpen(true);
      return;
    }
    if (action.moreSection) {
      setMoreSection(action.moreSection);
    }
    handleChangeTab(action.tab);
  };

  const handleOpenFormFromKiraDraft = (draft: ParsedTransactionDraft) => {
    openTransactionForm(draft.type, draft.walletId, {
      type: draft.type,
      amount: draft.amount,
      categoryId: draft.categoryId,
      walletId: draft.walletId,
      title: draft.title,
      dateISO: draft.dateISO,
    });
  };

  const openCreateWallet = () => {
    setEditingWallet(null);
    setWalletModalTab('info');
    setWalletModalOpen(true);
  };

  const openEditWallet = (wallet: Wallet, initialTab: 'info' | 'design' = 'info') => {
    setEditingWallet(wallet);
    setWalletModalTab(initialTab);
    setWalletModalOpen(true);
  };

  const handleSaveWallet = (input: WalletFormInput, editingId?: string) => {
    if (editingId) {
      updateWallet(editingId, input);
    } else {
      addWallet(input);
    }
  };

  const handlePayCreditCard = (creditWallet: Wallet) => {
    const sourceWallet = pickDefaultPaymentSourceWallet(wallets, creditWallet.id);
    if (!sourceWallet) {
      showNoticeToast(
        isEn
          ? 'Add another bank/e-wallet account first to pay this credit card bill.'
          : 'Tambahkan dompet bank/e-wallet lain terlebih dahulu untuk membayar tagihan kartu kredit.'
      );
      return;
    }
    const billAmount = Math.max(0, Math.round(creditWallet.balance));
    openTransactionForm('transfer', sourceWallet.id, {
      type: 'transfer',
      walletId: sourceWallet.id,
      toWalletId: creditWallet.id,
      amount: billAmount > 0 ? billAmount : undefined,
      title: isEn
        ? `Pay ${creditWallet.shortName} Bill`
        : `Bayar Tagihan ${creditWallet.shortName}`,
    });
  };

  const handleChangeTab = (nextTab: NavTab) => {
    if (nextTab === 'more') {
      setMoreSection('hub');
    }
    if (
      (activeTab === 'home' || activeTab === 'wallets') &&
      (nextTab === 'home' || nextTab === 'wallets') &&
      nextTab !== activeTab &&
      stageRef.current
    ) {
      stageRef.current.navigateTo(nextTab);
      return;
    }
    setActiveTab(nextTab);
  };

  const t = getTranslations(settings.language);
  const isEn = settings.language === 'English';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeTab, moreSection]);

  useEffect(() => {
    void syncNativeSystemBars(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    if (authReady && !(cloudUser && isResolvingCloudAuth)) {
      void hideNativeSplash();
    }
  }, [authReady, cloudUser, isResolvingCloudAuth]);

  const backHandlerRef = useRef<() => boolean>(() => false);
  backHandlerRef.current = () => {
    if (activeTab === 'more' && moreSection !== 'hub') {
      setMoreSection('hub');
      return true;
    }
    if (activeTab !== 'home') {
      handleChangeTab('home');
      return true;
    }
    return false;
  };

  useEffect(() => {
    return registerAndroidBackHandler({
      onHandleInAppBack: () => backHandlerRef.current(),
    });
  }, []);

  const isSessionInteractive = Boolean(
    authReady && !(cloudUser && isResolvingCloudAuth) && (cloudUser || isGuestMode) && !isAppLocked
  );
  const pendingDeepLinkRef = useRef<SakuDeepLinkAction | null>(null);
  const processedNativeNotifIdsRef = useRef<Set<string>>(new Set());

  const executeDeepLinkAction = (action: SakuDeepLinkAction) => {
    switch (action.type) {
      case 'add_transaction':
        openTransactionForm('expense');
        break;
      case 'open_emoney':
        setEmoneyOpen(true);
        break;
      case 'open_kira':
        openKira();
        break;
      case 'navigate':
        if (action.moreSection) {
          setMoreSection(action.moreSection);
        }
        handleChangeTab(action.tab);
        break;
    }
  };

  const executeDeepLinkRef = useRef(executeDeepLinkAction);
  executeDeepLinkRef.current = executeDeepLinkAction;

  const ingestNativeNotifications = (items: NativeCapturedNotificationItem[]) => {
    if (items.length === 0) return;
    const prefs = loadNotificationCapturePrefs();
    if (!prefs.enabled) return;

    let addedCount = 0;
    let lastTitle = '';
    const updatedLogs: CapturedNotificationLog[] = [...prefs.recentCaptured];

    for (const item of items) {
      if (!item?.id || !item?.text || processedNativeNotifIdsRef.current.has(item.id)) {
        continue;
      }
      processedNativeNotifIdsRef.current.add(item.id);

      const parsed = parseBankNotificationText({
        text: item.text,
        appId: item.appId as NotificationAppId,
        allowedAppIds: prefs.selectedAppIds,
        wallets,
      });

      if (parsed.status !== 'parsed') continue;

      const created = addTransaction({
        type: parsed.draft.type,
        amount: parsed.draft.amount,
        title: parsed.draft.title,
        categoryId: parsed.draft.categoryId,
        walletId: parsed.draft.walletId,
        dateISO: parsed.draft.dateISO,
        note: parsed.draft.note,
        includeInReport: true,
      });

      if (!created) continue;
      addedCount += 1;
      lastTitle = `${created.title} (${formatIDR(created.amount)})`;

      updatedLogs.unshift({
        id: item.id,
        txId: created.id,
        appId: parsed.app.id,
        appName: parsed.app.name,
        rawText: item.text.trim(),
        amount: created.amount,
        title: created.title,
        walletName: parsed.walletLabel,
        type: created.type,
        capturedAtISO: created.dateISO,
        status: 'recorded',
      });
    }

    if (addedCount > 0) {
      saveNotificationCapturePrefs({
        ...prefs,
        recentCaptured: updatedLogs.slice(0, 15),
      });
      window.dispatchEvent(new CustomEvent('saku:notif-captured'));
      showNoticeToast(
        addedCount === 1
          ? isEn
            ? `Auto-logged from notification: ${lastTitle}`
            : `Tercatat otomatis dari notifikasi: ${lastTitle}`
          : isEn
            ? `Auto-logged ${addedCount} transactions from notifications`
            : `Tercatat ${addedCount} transaksi otomatis dari notifikasi`
      );
    }
  };

  const drainAndSyncOnResumeRef = useRef<() => void>(() => undefined);
  drainAndSyncOnResumeRef.current = () => {
    if (!isAndroidCapacitorRuntime()) return;
    if (cloudUser || isGuestMode) {
      void syncNativeAndroidWidget({
        summary,
        streakDays,
        isBalanceHidden,
        widgetTheme: settings.widgetTheme,
        language: settings.language,
      });
      void SakuNotifCapture.consumePendingNotifications()
        .then((res) => {
          if (Array.isArray(res?.items) && res.items.length > 0) {
            ingestNativeNotifications(res.items);
          }
        })
        .catch(() => undefined);
    }
  };

  useEffect(() => {
    return registerNativeLaunchAndDeepLinks({
      onDeepLink: (action) => {
        if (!isSessionInteractive) {
          pendingDeepLinkRef.current = action;
          return;
        }
        executeDeepLinkRef.current(action);
      },
      onAppResume: () => {
        drainAndSyncOnResumeRef.current();
      },
    });
  }, [isSessionInteractive]);

  useEffect(() => {
    if (!isSessionInteractive || !pendingDeepLinkRef.current) return;
    const queued = pendingDeepLinkRef.current;
    pendingDeepLinkRef.current = null;
    executeDeepLinkRef.current(queued);
  }, [isSessionInteractive]);

  useEffect(() => {
    if (!isAndroidCapacitorRuntime() || !authReady || (cloudUser && isResolvingCloudAuth)) {
      return;
    }
    if (!cloudUser && !isGuestMode) return;

    void syncNativeAndroidWidget({
      summary,
      streakDays,
      isBalanceHidden,
      widgetTheme: settings.widgetTheme,
      language: settings.language,
    });
  }, [
    authReady,
    cloudUser,
    isResolvingCloudAuth,
    isGuestMode,
    summary,
    streakDays,
    isBalanceHidden,
    settings.widgetTheme,
    settings.language,
  ]);

  const ingestNativeRef = useRef(ingestNativeNotifications);
  ingestNativeRef.current = ingestNativeNotifications;

  useEffect(() => {
    if (!isAndroidCapacitorRuntime() || !authReady || (cloudUser && isResolvingCloudAuth)) {
      return;
    }
    if (!cloudUser && !isGuestMode) return;

    const prefs = loadNotificationCapturePrefs();
    void SakuNotifCapture.setConfig({
      enabled: prefs.enabled,
      selectedAppIds: prefs.selectedAppIds,
    }).catch(() => undefined);

    void SakuNotifCapture.consumePendingNotifications()
      .then((res) => {
        if (Array.isArray(res?.items) && res.items.length > 0) {
          ingestNativeRef.current(res.items);
        }
      })
      .catch(() => undefined);

    let removed = false;
    let handle: { remove: () => Promise<void> } | null = null;
    void SakuNotifCapture.addListener('notificationCaptured', (item) => {
      if (!removed && item) {
        ingestNativeRef.current([item]);
      }
    })
      .then((h) => {
        if (removed) void h.remove();
        else handle = h;
      })
      .catch(() => undefined);

    return () => {
      removed = true;
      if (handle) void handle.remove();
    };
  }, [authReady, cloudUser, isResolvingCloudAuth, isGuestMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem('saku_notif_dismissed_v1', JSON.stringify(dismissedNotifIds));
    } catch {
      // ignore
    }
  }, [dismissedNotifIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem('saku_notif_read_v1', JSON.stringify(readNotifIds));
    } catch {
      // ignore
    }
  }, [readNotifIds]);

  const notifications = useMemo(
    () =>
      buildAppNotifications({
        recurringItems,
        categoryBudgetProgress,
        debts,
        wallets,
        settings,
        streakDays,
        monthlyExpense: summary.monthlyExpense,
        monthlyBudget: summary.monthlyBudget,
        dismissedIds: dismissedNotifIds,
        readIds: readNotifIds,
      }),
    [
      recurringItems,
      categoryBudgetProgress,
      debts,
      wallets,
      settings,
      streakDays,
      summary.monthlyExpense,
      summary.monthlyBudget,
      dismissedNotifIds,
      readNotifIds,
    ]
  );

  const handleOpenAlerts = () => {
    setNotifInboxOpen(true);
  };

  const handleMarkAllNotificationsRead = () => {
    setReadNotifIds((prev) => Array.from(new Set([...prev, ...notifications.map((n) => n.id)])));
  };

  const handleDismissNotification = (id: string) => {
    setDismissedNotifIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleNavigateNotification = (target: AppNotificationTarget, id: string) => {
    setReadNotifIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (target.moreSection) {
      setMoreSection(target.moreSection);
    }
    handleChangeTab(target.tab);
  };

  const isForcedCloudSetup = Boolean(cloudUser && postLoginDecision === 'force-setup');
  const isOnboardingOpen = showOnboarding || isForcedCloudSetup;

  const handleCompleteOnboarding = (choice: 'setup' | 'empty' = 'setup') => {
    if (!cloudUser) {
      try {
        window.localStorage.setItem('saku_guest_onboarding_done_v1', '1');
      } catch {
        // ignore
      }
    }
    if (isForcedCloudSetup || postLoginDecision === 'ask-setup') {
      resolvePostLoginDecision(choice);
    }
    setOnboardingIsReplay(false);
    setShowOnboarding(false);
  };

  const isStageActive = activeTab === 'home' || activeTab === 'wallets';
  const surface = getThemeSurfaceTokens(settings.theme);
  const isLightTheme = surface.isLight;
  const hasUnreadAlerts = notifications.some((n) => n.isUnread);

  const handleOpenProfileFromHeader = () => {
    setMoreSection('profile');
    setActiveTab('more');
  };

  const handleExportCsvReport = () => {
    void import('./utils/reportExport').then(async ({ buildTransactionsCsv }) => {
      const csv = buildTransactionsCsv(transactions, summary);
      const filename = `saku-laporan-${new Date().toISOString().slice(0, 10)}.csv`;
      const result = await exportTextDocument({
        filename,
        content: csv,
        mimeType: 'text/csv;charset=utf-8;',
        title: isEn ? 'Saku Financial Report CSV' : 'Laporan Keuangan Saku CSV',
      });
      if (!result.ok) {
        showNoticeToast(isEn ? 'Failed to export CSV report' : 'Gagal mengekspor laporan CSV');
        return;
      }
      showNoticeToast(
        result.mode === 'android-downloads'
          ? isEn
            ? `Saved to ${result.location || 'Downloads'}`
            : `Tersimpan di ${result.location || 'Folder Download'}`
          : isEn
            ? 'Financial CSV report ready'
            : 'Laporan keuangan CSV berhasil disiapkan'
      );
    });
  };

  const handleWidgetAction = (id: WidgetId) => {
    switch (id) {
      case 'nw':
        setMoreSection('assets');
        setActiveTab('more');
        break;
      case 'sp':
        setActiveTab('analytics');
        break;
      case 'sf':
        setMoreSection('budgeting');
        setActiveTab('more');
        break;
      case 'nd':
        setMoreSection('subscriptions');
        setActiveTab('more');
        break;
      case 'wl':
        handleChangeTab('wallets');
        break;
      case 'cf':
        setMoreSection('targets');
        setActiveTab('more');
        break;
    }
  };

  if (!authReady || (cloudUser && isResolvingCloudAuth)) {
    const statusLabel = cloudUser
      ? isEn
        ? 'Checking your Saku account...'
        : 'Memeriksa data akun Saku...'
      : isEn
        ? 'Preparing your Saku account...'
        : 'Menyiapkan akun Saku...';

    return (
      <MotionConfig reducedMotion={settings.animationLevel === 'off' ? 'always' : 'user'}>
        <HomeDashboardSkeleton
          theme={settings.theme}
          statusLabel={statusLabel}
          showTicker={showTicker}
          navbarStyle={settings.navbarStyle}
        />
      </MotionConfig>
    );
  }

  if (cloudUser && cloudResolveError) {
    return (
      <MotionConfig reducedMotion={settings.animationLevel === 'off' ? 'always' : 'user'}>
        <div
          data-testid="auth-resolve-error-screen"
          className="relative flex min-h-dvh w-full flex-col items-center justify-center bg-[#F5F6F3] px-6 text-[#11140C]"
        >
          <SubtleTopBackdrop isLight />
          <div className="relative z-10 w-full max-w-sm rounded-[28px] border border-black/[0.06] bg-white p-6 text-center shadow-xl">
            <h2 className="font-display text-lg font-extrabold text-[#11140C]">
              {isEn ? 'Could not sync account' : 'Gagal memuat akun Saku'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#62685B]">{cloudResolveError}</p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                data-testid="auth-resolve-retry-btn"
                onClick={retryCloudResolution}
                className="flex h-12 w-full items-center justify-center rounded-full bg-saku-lime text-sm font-extrabold text-[var(--saku-accent-fg)] shadow-sm transition-transform hover:bg-saku-lime-hover active:scale-[0.98]"
              >
                {isEn ? 'Try Again' : 'Coba Lagi'}
              </button>
              <button
                type="button"
                data-testid="auth-resolve-signout-btn"
                onClick={() => void signOutCloud()}
                className="flex h-11 w-full items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F6F3] text-xs font-bold text-[#11140C] hover:bg-[#ECEEE9]"
              >
                {isEn ? 'Back to Sign In' : 'Kembali ke Halaman Masuk'}
              </button>
            </div>
          </div>
        </div>
      </MotionConfig>
    );
  }

  if (!cloudUser && !isGuestMode) {
    return (
      <MotionConfig reducedMotion={settings.animationLevel === 'off' ? 'always' : 'user'}>
        <Suspense fallback={<AuthScreenSkeleton />}>
          <LoginScreen
            isAuthBusy={isAuthBusy}
            authError={authError}
            language={settings.language}
            onSignInGoogle={signInWithGoogle}
            onContinueWithoutAccount={() => {
              enterGuestMode();
              let shouldOpenSetup = true;
              try {
                shouldOpenSetup =
                  window.localStorage.getItem('saku_guest_onboarding_done_v1') !== '1';
              } catch {
                shouldOpenSetup = true;
              }
              if (shouldOpenSetup) {
                setOnboardingIsReplay(false);
                setShowOnboarding(true);
              }
            }}
          />
        </Suspense>
        <TopActionToast toast={topToast} onDismiss={dismissTopToast} />
        <OfflineIndicator language={settings.language} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={settings.animationLevel === 'off' ? 'always' : 'user'}>
      {isAppLocked ? (
        <Suspense fallback={<AuthScreenSkeleton dark />}>
          <BiometricLockScreen
            userName={profile.name}
            lockMethod={settings.appLockMethod}
            language={settings.language}
            onUnlock={unlockApp}
          />
        </Suspense>
      ) : (
      <div
        data-theme={settings.theme}
        data-accent={settings.accentColor}
        data-animation={settings.animationLevel}
        className={`relative min-h-dvh w-full flex flex-col overflow-x-hidden transition-colors ${surface.appCanvas}`}
      >
        {/* Subtle atmospheric radial glow & sweeping accent waves */}
        <SubtleTopBackdrop isLight={isLightTheme} />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col">
          {demoModeEnabled && (
            <div
              data-testid="demo-mode-banner"
              className="mx-auto mt-2 mb-0.5 flex items-center gap-2 rounded-full border border-saku-lime/35 bg-[#151A0E]/95 px-3.5 py-1 text-[11px] font-bold text-white shadow-md"
            >
              <span className="h-2 w-2 rounded-full bg-saku-lime" aria-hidden="true" />
              <span>{isEn ? 'Demo Data Active' : 'Data Demo Aktif'}</span>
              <button
                type="button"
                data-testid="demo-banner-off-btn"
                onClick={() => void toggleDemoMode(false)}
                className="ml-1 rounded-full bg-saku-lime px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover"
              >
                {isEn ? 'Turn off' : 'Matikan'}
              </button>
            </div>
          )}

          {/* Main Active Screen */}
          <main className="flex flex-1 flex-col">
            {isStageActive && (
              <WalletTransitionStage
                ref={stageRef}
                activeTab={activeTab}
                theme={settings.theme}
                language={settings.language}
                animationLevel={settings.animationLevel}
                settings={settings}
                homeHeader={
                  <HeaderBar
                    avatarInitial={profile.avatarInitial}
                    photoUrl={cloudPhotoUrl}
                    streakDays={streakDays}
                    showTicker={showTicker}
                    tickerMoving={settings.tickerMoving}
                    ratesRefreshKey={marketRatesRefreshKey}
                    theme={settings.theme}
                    language={settings.language}
                    hasUnreadAlerts={hasUnreadAlerts}
                    onOpenStreak={() => setStreakOpen(true)}
                    onOpenProfile={handleOpenProfileFromHeader}
                    onOpenAlerts={handleOpenAlerts}
                    onOpenSavvy={() => openKira()}
                  />
                }
                walletsHeader={
                  <HeaderBar
                    avatarInitial={profile.avatarInitial}
                    photoUrl={cloudPhotoUrl}
                    title={t.wallets.title}
                    streakDays={streakDays}
                    showTicker={false}
                    theme={settings.theme}
                    language={settings.language}
                    hasUnreadAlerts={false}
                    onOpenStreak={() => setStreakOpen(true)}
                    onOpenProfile={handleOpenProfileFromHeader}
                    onOpenAlerts={handleOpenAlerts}
                    rightActions={
                      <>
                        <button
                          type="button"
                          onClick={() => setEmoneyOpen(true)}
                          data-testid="wallets-header-nfc"
                          aria-label={isEn ? 'Check e-money NFC balance' : 'Cek saldo e-money NFC'}
                          className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-saku-lime ${
                            isLightTheme
                              ? 'bg-[#14170F] text-saku-lime hover:bg-[#1E2317]'
                              : `${surface.headerButton} text-saku-lime`
                          }`}
                        >
                          <Nfc className="h-[18px] w-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={openCreateWallet}
                          data-testid="wallets-header-add"
                          aria-label={isEn ? 'Add new wallet' : 'Tambah dompet baru'}
                          className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-saku-lime ${
                            isLightTheme
                              ? 'bg-[#14170F] text-white hover:bg-[#1E2317]'
                              : surface.headerButton
                          }`}
                        >
                          <Plus className="h-4 w-4 text-saku-lime stroke-[2.4]" />
                          <span>{t.wallets.add}</span>
                        </button>
                      </>
                    }
                  />
                }
                wallets={wallets}
                transactions={transactions}
                recurringItems={recurringItems}
                categoryBudgetProgress={categoryBudgetProgress}
                savingsGoals={savingsGoals}
                debts={debts}
                assets={assets}
                shortcuts={shortcuts}
                summary={summary}
                selectedWalletId={selectedWalletId}
                isBalanceHidden={isBalanceHidden}
                showCardDetails={settings.showCardDetails ?? true}
                onCommitTab={(tab) => setActiveTab(tab)}
                onSelectWallet={setSelectedWalletId}
                onTogglePrivacy={toggleBalanceHidden}
                onQuickAdd={(wId) => openTransactionForm('expense', wId)}
                onQuickTransfer={(wId) => openTransactionForm('transfer', wId)}
                onOpenAnalytics={() => setActiveTab('analytics')}
                onOpenBudgeting={() => {
                  setMoreSection('budgeting');
                  setActiveTab('more');
                }}
                onOpenSubscriptions={() => {
                  setMoreSection('subscriptions');
                  setActiveTab('more');
                }}
                onOpenTargets={() => {
                  setMoreSection('targets');
                  setActiveTab('more');
                }}
                onOpenDebts={() => {
                  setMoreSection('debts');
                  setActiveTab('more');
                }}
                onSelectTransaction={(tx) => setSelectedTx(tx)}
                onCreateWallet={openCreateWallet}
                onEditWallet={openEditWallet}
                onTriggerShortcut={handleTriggerShortcut}
                onOpenShortcutManager={() => setShortcutModalOpen(true)}
                onOpenEmoneyScan={() => setEmoneyOpen(true)}
                onWidgetAction={handleWidgetAction}
                onOpenWidgetsManager={() => setWidgetsModalOpen(true)}
                onRefreshHome={refreshHomeData}
                onPayCreditCard={handlePayCreditCard}
              />
            )}

            {activeTab === 'analytics' && (
              <Suspense fallback={<AnalyticsSkeleton theme={settings.theme} />}>
                <AnalyticsView
                  header={
                    <HeaderBar
                      avatarInitial={profile.avatarInitial}
                      photoUrl={cloudPhotoUrl}
                      title={t.analytics.title}
                      streakDays={streakDays}
                      showTicker={false}
                      theme={settings.theme}
                      language={settings.language}
                      hasUnreadAlerts={false}
                      onOpenStreak={() => setStreakOpen(true)}
                      onOpenProfile={handleOpenProfileFromHeader}
                      onOpenAlerts={handleOpenAlerts}
                      rightActions={
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              openKira(
                                `Tolong analisis laporan keuanganku bulan ini: pemasukan ${formatIDR(
                                  summary.monthlyIncome
                                )}, pengeluaran ${formatIDR(summary.monthlyExpense)} dari anggaran ${formatIDR(
                                  summary.monthlyBudget
                                )}.`
                              )
                            }
                            data-testid="analytics-header-ai"
                            aria-label={
                              isEn ? 'Ask Kira AI about reports' : 'Tanya Kira AI tentang laporan'
                            }
                            className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-saku-lime ${
                              isLightTheme
                                ? 'bg-saku-lime text-[var(--saku-accent-fg)] hover:bg-saku-lime-hover'
                                : 'bg-saku-lime/15 text-saku-lime ring-1 ring-saku-lime/35 hover:bg-saku-lime/25'
                            }`}
                          >
                            <Sparkles className="h-4 w-4 stroke-[2.2]" />
                            <span>{t.analytics.aiBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleExportCsvReport}
                            data-testid="analytics-header-export"
                            aria-label={isEn ? 'Export CSV report' : 'Ekspor laporan CSV'}
                            className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-saku-lime ${surface.headerButton}`}
                          >
                            <Download className="h-4 w-4" />
                            <span>{t.analytics.exportBtn}</span>
                          </button>
                        </>
                      }
                    />
                  }
                  summary={summary}
                  transactions={transactions}
                  recurringItems={recurringItems}
                  isBalanceHidden={isBalanceHidden}
                  theme={settings.theme}
                  language={settings.language}
                  onUpdateBudget={setMonthlyBudget}
                  onOpenSavvy={(prompt) => openKira(prompt)}
                  onOpenShareReport={() => setShareReportOpen(true)}
                />
              </Suspense>
            )}

            {activeTab === 'more' && (
              <Suspense
                fallback={
                  moreSection === 'hub' ? (
                    <MoreHubSkeleton theme={settings.theme} />
                  ) : (
                    <ScreenListSkeleton theme={settings.theme} />
                  )
                }
              >
                <MoreView
                  activeSection={moreSection}
                  onChangeSection={setMoreSection}
                  wallets={wallets}
                  transactions={transactions}
                  shortcuts={shortcuts}
                  monthlyBudget={monthlyBudget}
                  categoryBudgetProgress={categoryBudgetProgress}
                  recurringItems={recurringItems}
                  savingsGoals={savingsGoals}
                  debts={debts}
                  debtSummary={debtSummary}
                  assets={assets}
                  totalWalletBalance={summary.totalBalance}
                  profile={profile}
                  settings={settings}
                  isBalanceHidden={isBalanceHidden}
                  showTicker={showTicker}
                  streakDays={streakDays}
                  streakProfile={streakProfile}
                  onTogglePrivacy={toggleBalanceHidden}
                  onToggleTicker={toggleTicker}
                  onOpenStreak={() => setStreakOpen(true)}
                  onOpenShareReport={() => setShareReportOpen(true)}
                  onOpenEmoneyScan={() => setEmoneyOpen(true)}
                  onOpenSavvy={() => openKira()}
                  onOpenSplitBill={() => openSplitBill()}
                  onToggleFeatureShortcut={toggleFeatureShortcut}
                  onUpdateMonthlyBudget={setMonthlyBudget}
                  onUpdateCategoryBudget={updateCategoryBudget}
                  onAddRecurring={addRecurringItem}
                  onUpdateRecurring={updateRecurringItem}
                  onToggleRecurringActive={toggleRecurringActive}
                  onSkipRecurringCycle={skipRecurringCycle}
                  onDeleteRecurring={deleteRecurringItem}
                  onLogRecurringNow={logRecurringNow}
                  onAddGoal={addSavingsGoal}
                  onContributeGoal={contributeToGoal}
                  onDeleteGoal={deleteSavingsGoal}
                  onAddDebt={addDebtRecord}
                  onToggleDebtSettled={toggleDebtSettled}
                  onRecordDebtPayment={recordDebtPayment}
                  onDeleteDebt={deleteDebtRecord}
                  onAddAsset={addAsset}
                  onUpdateAsset={updateAsset}
                  onDeleteAsset={deleteAsset}
                  onSelectTransaction={(tx) => setSelectedTx(tx)}
                  onAddTransactionForDate={(dateKey) =>
                    openTransactionForm('expense', undefined, {
                      type: 'expense',
                      dateISO: `${dateKey}T${getLocalNowTimeHM()}`,
                    })
                  }
                  onUpdateProfile={updateProfile}
                  onTogglePinnedBadge={togglePinnedBadge}
                  onUpdateSettings={updateSettings}
                  notificationSync={notificationSync}
                  onLockNow={lockAppNow}
                  onOpenNotificationSettings={() => setNotifSettingsOpen(true)}
                  onOpenNotificationCapture={() => setNotifCaptureOpen(true)}
                  onOpenOnboarding={() => {
                    setOnboardingIsReplay(true);
                    setShowOnboarding(true);
                  }}
                  onOpenWidgets={() => setWidgetsModalOpen(true)}
                  onOpenShortcutsManager={() => setShortcutModalOpen(true)}
                  onOpenAiEntryMode={(mode) => openTransactionForm('expense', undefined, null, mode)}
                  onExportCsvReport={handleExportCsvReport}
                  onTestReminder={triggerTestReminder}
                  onExportBackup={exportBackupJson}
                  onImportBackup={importBackupJson}
                  onResetPrototype={resetAccountData}
                  cloudEmail={cloudUser?.email ?? null}
                  cloudPhotoUrl={cloudPhotoUrl}
                  cloudSyncStatus={cloudSyncStatus}
                  isGuestMode={isGuestMode}
                  demoModeEnabled={demoModeEnabled}
                  isAuthBusy={isAuthBusy}
                  onBindGoogle={bindGuestWithGoogle}
                  onSignInGoogle={signInWithGoogle}
                  onSignOutCloud={signOutCloud}
                  onExitGuestToLogin={exitGuestToLogin}
                  onToggleDemoMode={toggleDemoMode}
                />
              </Suspense>
            )}
          </main>
        </div>

        {/* Floating Pill Bottom Navigation */}
        <FloatingNav
          activeTab={activeTab}
          navbarStyle={settings.navbarStyle}
          glassStyle={settings.glassStyle}
          theme={settings.theme}
          language={settings.language}
          onChangeTab={handleChangeTab}
          onOpenAdd={() => openTransactionForm('expense')}
        />

        {/* Interactive Modals (lazy-mounted on first open) */}
        <Suspense fallback={null}>
          {mountTxForm && (
            <TransactionFormModal
              isOpen={formOpen}
              editingTransaction={editingTx}
              initialType={formInitialType}
              initialPrefill={formPrefill}
              initialAiMode={formInitialAiMode}
              wallets={wallets}
              defaultWalletId={formDefaultWalletId}
              onClose={() => {
                setFormOpen(false);
                setEditingTx(null);
                setFormPrefill(null);
                setFormInitialAiMode(null);
              }}
              onSubmit={(input) => {
                if (editingTx) {
                  updateTransaction(editingTx.id, input);
                } else {
                  addTransaction(input);
                }
              }}
            />
          )}

          {mountTxDetail && (
            <TransactionDetailModal
              transaction={selectedTx}
              onClose={() => setSelectedTx(null)}
              onEdit={openEditTransaction}
              onDuplicate={duplicateTransaction}
              onDelete={deleteTransaction}
              onSplitBill={(tx) =>
                openSplitBill({
                  title: tx.title,
                  totalAmount: tx.amount,
                  walletId: tx.walletId,
                  categoryId: tx.categoryId,
                  fromTransactionId: tx.id,
                })
              }
            />
          )}

          {mountStreak && (
            <StreakModal
              isOpen={streakOpen}
              streakDays={streakDays}
              streakProfile={streakProfile}
              onClose={() => setStreakOpen(false)}
              onOpenShareReport={() => setShareReportOpen(true)}
            />
          )}

          {mountShareReport && smartForecast && (
            <ShareReportModal
              isOpen={shareReportOpen}
              userName={profile.name}
              periodLabel={formatMonthKeyLabel(getLocalCurrentMonthKey())}
              summary={summary}
              forecast={smartForecast}
              streakDays={streakDays}
              streakProfile={streakProfile}
              transactions={transactions.filter((tx) =>
                tx.dateISO.startsWith(getLocalCurrentMonthKey())
              )}
              initialHideAmounts={isBalanceHidden}
              onClose={() => setShareReportOpen(false)}
              onNotify={(msg) => showNoticeToast(msg)}
            />
          )}

          {mountSplitBill && (
            <Suspense fallback={null}>
              <SplitBillModal
                isOpen={splitBillOpen}
                wallets={wallets}
                defaultWalletId={selectedWalletId}
                suggestedFriends={suggestedSplitFriends}
                prefill={splitBillPrefill}
                theme={settings.theme}
                onClose={() => {
                  setSplitBillOpen(false);
                  setSplitBillPrefill(null);
                }}
                onSave={addSplitBillResult}
                onNotify={showNoticeToast}
              />
            </Suspense>
          )}

          {mountEmoney && (
            <EmoneyScanModal
              isOpen={emoneyOpen}
              onClose={() => setEmoneyOpen(false)}
              onTopUpOrRecord={(provider) =>
                openTransactionForm('expense', wallets[0]?.id, {
                  type: 'expense',
                  categoryId: 'transport',
                  title: `Top Up ${provider}`,
                })
              }
            />
          )}

          {mountWalletForm && (
            <WalletFormModal
              isOpen={walletModalOpen}
              editingWallet={editingWallet}
              initialTab={walletModalTab}
              canDelete={wallets.length > 1}
              onClose={() => setWalletModalOpen(false)}
              onSave={handleSaveWallet}
              onDelete={deleteWallet}
            />
          )}

          {mountShortcutModal && (
            <ShortcutManagerModal
              isOpen={shortcutModalOpen}
              shortcuts={shortcuts}
              wallets={wallets}
              onClose={() => setShortcutModalOpen(false)}
              onAddShortcut={addShortcut}
              onDeleteShortcut={deleteShortcut}
              onToggleFeatureShortcut={toggleFeatureShortcut}
            />
          )}

          {mountKira && kiraContext && (
            <SavvyChatModal
              isOpen={kiraOpen}
              initialPrompt={kiraInitialPrompt}
              userName={profile.name}
              wallets={wallets}
              appContext={kiraContext}
              onClose={() => {
                setKiraOpen(false);
                setKiraInitialPrompt(null);
              }}
              onSaveTransaction={addTransaction}
              onOpenFormWithDraft={handleOpenFormFromKiraDraft}
              onNavigateApp={handleNavigateFromKira}
            />
          )}

          {mountNotifInbox && (
            <NotificationsInboxModal
              isOpen={notifInboxOpen}
              notifications={notifications}
              theme={settings.theme}
              onClose={() => setNotifInboxOpen(false)}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onDismissItem={handleDismissNotification}
              onNavigateTarget={handleNavigateNotification}
              onOpenSettings={() => setNotifSettingsOpen(true)}
            />
          )}

          {mountNotifSettings && (
            <NotificationSettingsModal
              isOpen={notifSettingsOpen}
              settings={settings}
              theme={settings.theme}
              onUpdateSettings={updateSettings}
              onOpenNotificationCapture={() => {
                setNotifSettingsOpen(false);
                setNotifCaptureReturnTarget('notif-settings');
                setNotifCaptureOpen(true);
              }}
              onClose={() => setNotifSettingsOpen(false)}
            />
          )}

          {mountNotifCapture && (
            <NotificationCaptureModal
              isOpen={notifCaptureOpen}
              canGoBack={notifCaptureReturnTarget === 'notif-settings'}
              settings={settings}
              wallets={wallets}
              transactions={transactions}
              onClose={() => {
                setNotifCaptureOpen(false);
                if (notifCaptureReturnTarget === 'notif-settings') {
                  setNotifCaptureReturnTarget(null);
                  setNotifSettingsOpen(true);
                }
              }}
              onRecordTransaction={addTransaction}
              onUndoTransaction={deleteTransaction}
              onEditTransaction={(tx) => {
                setNotifCaptureReturnTarget(null);
                openEditTransaction(tx);
              }}
            />
          )}

          {mountWidgetsModal && (
            <WidgetsModal
              isOpen={widgetsModalOpen}
              settings={settings}
              summary={summary}
              wallets={wallets}
              transactions={transactions}
              recurringItems={recurringItems}
              savingsGoals={savingsGoals}
              assets={assets}
              debts={debts}
              streakDays={streakDays}
              isBalanceHidden={isBalanceHidden}
              onClose={() => setWidgetsModalOpen(false)}
              onUpdateSettings={updateSettings}
              onWidgetAction={handleWidgetAction}
              onNotify={showNoticeToast}
            />
          )}

          {isOnboardingOpen && (
            <OnboardingScreen
              language={settings.language}
              initialCurrency={settings.currency}
              isReplay={onboardingIsReplay && !isForcedCloudSetup}
              onFinishSetup={(res) => {
                applySetupWizardResult(res);
                handleCompleteOnboarding('setup');
              }}
              onExploreDemo={() => {
                void toggleDemoMode(true);
                handleCompleteOnboarding('empty');
              }}
              onSkip={() => handleCompleteOnboarding('empty')}
            />
          )}

          {pendingBindConflict && (
            <AccountBindModal
              conflict={pendingBindConflict}
              language={settings.language}
              isBusy={isAuthBusy}
              onResolve={resolveAccountBindConflict}
              onCancel={cancelAccountBind}
            />
          )}

          {cloudUser &&
            postLoginDecision === 'ask-setup' &&
            !pendingBindConflict &&
            !isOnboardingOpen && (
              <EmptyAccountSetupModal
                email={cloudUser.email || profile.email}
                displayName={cloudUser.displayName}
                language={settings.language}
                isBusy={isAuthBusy}
                onChooseSetup={() => {
                  resolvePostLoginDecision('setup');
                  setOnboardingIsReplay(false);
                  setShowOnboarding(true);
                }}
                onChooseEmpty={() => {
                  resolvePostLoginDecision('empty');
                }}
              />
            )}
        </Suspense>

        <TopActionToast
          toast={topToast}
          onUndo={topToast?.undoLabel ? undoTopToast : undefined}
          onDismiss={dismissTopToast}
        />

        <StreakCelebrationBanner
          streakNotice={streakNotice}
          onDismiss={dismissStreakNotice}
          onOpenStreakModal={() => setStreakOpen(true)}
        />

        <OfflineIndicator language={settings.language} />
      </div>
      )}
    </MotionConfig>
  );
}
