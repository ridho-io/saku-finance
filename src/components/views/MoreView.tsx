import {
  ArrowRight,
  CalendarDays,
  Flame,
  Gauge,
  Gem,
  Handshake,
  Nfc,
  Repeat,
  Settings,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { ScreenListSkeleton } from '../shared/AppSkeletons';
import type {
  CloudSyncStatus,
  NewAssetInput,
  NewDebtInput,
  NewGoalInput,
  NewRecurringInput,
} from '../../hooks/usePrototypeFinance';
import type { NotificationSyncResult } from '../../services/localNotifications';
import type {
  AppSettings,
  AssetItem,
  DebtRecord,
  HomeShortcut,
  HomeShortcutAction,
  MoreSection,
  RecurringItem,
  SavingsGoal,
  Transaction,
  UserProfile,
  Wallet,
} from '../../types/finance';
import { computeAssetPortfolioSummary } from '../../utils/assets';
import { formatShortDateKey, getLocalTodayDateKey } from '../../utils/datePicker';
import { computeDebtRatioSplit } from '../../utils/featureInsights';
import type {
  CategoryBudgetProgress,
  DebtSummary,
  StreakProfile,
} from '../../utils/financeModules';
import { formatIDR } from '../../utils/formatters';
import { getTranslations } from '../../utils/i18n';
import type { ScheduledBillReminder } from '../../utils/recurringReminders';
import { getThemeSurfaceTokens } from '../../utils/themeSurface';
import { AppIcon } from '../shared/AppIcon';
import { SubtleCardMotif } from '../shared/SubtleAccentMotif';

const AssetsView = lazy(() =>
  import('./AssetsView').then((m) => ({ default: m.AssetsView }))
);
const BudgetingView = lazy(() =>
  import('./BudgetingView').then((m) => ({ default: m.BudgetingView }))
);
const CalendarView = lazy(() =>
  import('./CalendarView').then((m) => ({ default: m.CalendarView }))
);
const DebtsView = lazy(() =>
  import('./DebtsView').then((m) => ({ default: m.DebtsView }))
);
const TargetsView = lazy(() =>
  import('./TargetsView').then((m) => ({ default: m.TargetsView }))
);
const ProfileView = lazy(() =>
  import('./ProfileView').then((m) => ({ default: m.ProfileView }))
);
const SettingsView = lazy(() =>
  import('./SettingsView').then((m) => ({ default: m.SettingsView }))
);
const SubscriptionsView = lazy(() =>
  import('./SubscriptionsView').then((m) => ({ default: m.SubscriptionsView }))
);

interface MoreViewProps {
  activeSection: MoreSection;
  onChangeSection: (section: MoreSection) => void;
  wallets: Wallet[];
  transactions: Transaction[];
  shortcuts: HomeShortcut[];
  monthlyBudget: number;
  categoryBudgetProgress: CategoryBudgetProgress[];
  recurringItems: RecurringItem[];
  savingsGoals: SavingsGoal[];
  debts: DebtRecord[];
  debtSummary: DebtSummary;
  assets: AssetItem[];
  totalWalletBalance: number;
  profile: UserProfile;
  settings: AppSettings;
  isBalanceHidden: boolean;
  showTicker: boolean;
  streakDays: number;
  streakProfile: StreakProfile;
  onTogglePrivacy: () => void;
  onToggleTicker: () => void;
  onOpenStreak: () => void;
  onOpenShareReport?: () => void;
  onOpenEmoneyScan: () => void;
  onOpenSavvy?: () => void;
  onOpenSplitBill?: () => void;
  onToggleFeatureShortcut: (
    action: HomeShortcutAction,
    label: string,
    emoji: string
  ) => void;
  onUpdateMonthlyBudget: (limit: number) => void;
  onUpdateCategoryBudget: (categoryId: string, limit: number) => void;
  onAddRecurring: (input: NewRecurringInput) => void;
  onUpdateRecurring: (
    id: string,
    patch: Partial<
      Pick<
        RecurringItem,
        | 'title'
        | 'amount'
        | 'type'
        | 'cycle'
        | 'nextDueDateISO'
        | 'categoryId'
        | 'walletId'
        | 'emoji'
        | 'autoLog'
        | 'cardColor'
        | 'note'
      >
    >
  ) => void;
  onToggleRecurringActive: (id: string) => void;
  onSkipRecurringCycle: (id: string) => void;
  onDeleteRecurring: (id: string) => void;
  onLogRecurringNow: (item: RecurringItem, advanceSchedule?: boolean) => void;
  onAddGoal: (input: NewGoalInput) => void;
  onContributeGoal: (goalId: string, amount: number, walletId?: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onAddDebt: (input: NewDebtInput) => void;
  onToggleDebtSettled: (id: string) => void;
  onRecordDebtPayment: (
    debtId: string,
    amount: number,
    walletId: string,
    dateISO?: string,
    note?: string
  ) => void;
  onDeleteDebt: (id: string) => void;
  onUpdateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'email'>>) => void;
  onTogglePinnedBadge: (badgeId: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  notificationSync: NotificationSyncResult | null;
  onLockNow: () => void;
  onOpenNotificationSettings: () => void;
  onOpenNotificationCapture?: () => void;
  onOpenOnboarding: () => void;
  onOpenWidgets?: () => void;
  onOpenShortcutsManager?: () => void;
  onOpenAiEntryMode?: (mode: 'text' | 'voice' | 'scan') => void;
  onExportCsvReport?: () => void;
  onTestReminder: (
    reminder?: ScheduledBillReminder
  ) => Promise<{ ok: boolean; title: string; body: string }>;
  onExportBackup: () => string;
  onImportBackup: (rawText: string, fileName?: string) => { ok: boolean; message: string };
  onResetPrototype: () => Promise<boolean> | boolean | void;
  onAddAsset: (input: NewAssetInput) => void;
  onUpdateAsset: (assetId: string, patch: Partial<NewAssetInput>) => void;
  onDeleteAsset: (assetId: string) => void;
  onSelectTransaction: (tx: Transaction) => void;
  onAddTransactionForDate: (dateKey: string) => void;
  cloudEmail?: string | null;
  cloudPhotoUrl?: string | null;
  cloudSyncStatus?: CloudSyncStatus;
  isGuestMode?: boolean;
  demoModeEnabled?: boolean;
  isAuthBusy?: boolean;
  onBindGoogle?: () => Promise<boolean>;
  onSignInGoogle?: () => Promise<boolean>;
  onSignOutCloud?: () => Promise<void>;
  onExitGuestToLogin?: () => void;
  onToggleDemoMode?: (enable: boolean) => Promise<void>;
}

export function MoreView(props: MoreViewProps) {
  const { activeSection, onChangeSection } = props;
  const [avatarImgError, setAvatarImgError] = useState(false);

  useEffect(() => {
    setAvatarImgError(false);
  }, [props.cloudPhotoUrl]);

  if (activeSection === 'budgeting') {
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
      <BudgetingView
        monthlyBudget={props.monthlyBudget}
        categoryProgress={props.categoryBudgetProgress}
        shortcuts={props.shortcuts}
        theme={props.settings.theme}
        onBack={() => onChangeSection('hub')}
        onUpdateMonthlyBudget={props.onUpdateMonthlyBudget}
        onUpdateCategoryBudget={props.onUpdateCategoryBudget}
        onTogglePin={props.onToggleFeatureShortcut}
      />
      </Suspense>
    );
  }

  if (activeSection === 'subscriptions') {
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
      <SubscriptionsView
        items={props.recurringItems}
        wallets={props.wallets}
        shortcuts={props.shortcuts}
        theme={props.settings.theme}
        remindersEnabled={props.settings.remindersEnabled}
        notificationSync={props.notificationSync}
        onBack={() => onChangeSection('hub')}
        onAdd={props.onAddRecurring}
        onUpdateItem={props.onUpdateRecurring}
        onToggleActive={props.onToggleRecurringActive}
        onSkipCycle={props.onSkipRecurringCycle}
        onDelete={props.onDeleteRecurring}
        onLogNow={props.onLogRecurringNow}
        onToggleReminders={() =>
          props.onUpdateSettings({ remindersEnabled: !props.settings.remindersEnabled })
        }
        onTestReminder={props.onTestReminder}
        onTogglePin={props.onToggleFeatureShortcut}
      />
      </Suspense>
    );
  }

  if (activeSection === 'targets') {
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
      <TargetsView
        goals={props.savingsGoals}
        wallets={props.wallets}
        shortcuts={props.shortcuts}
        theme={props.settings.theme}
        onBack={() => onChangeSection('hub')}
        onAddGoal={props.onAddGoal}
        onContribute={props.onContributeGoal}
        onDeleteGoal={props.onDeleteGoal}
        onTogglePin={props.onToggleFeatureShortcut}
      />
      </Suspense>
    );
  }

  if (activeSection === 'debts') {
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
      <DebtsView
        debts={props.debts}
        debtSummary={props.debtSummary}
        wallets={props.wallets}
        shortcuts={props.shortcuts}
        theme={props.settings.theme}
        onBack={() => onChangeSection('hub')}
        onAddDebt={props.onAddDebt}
        onToggleSettled={props.onToggleDebtSettled}
        onRecordPayment={props.onRecordDebtPayment}
        onDeleteDebt={props.onDeleteDebt}
        onTogglePin={props.onToggleFeatureShortcut}
        onOpenSplitBill={props.onOpenSplitBill}
      />
      </Suspense>
    );
  }

  if (activeSection === 'profile') {
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
      <ProfileView
        profile={props.profile}
        photoUrl={props.cloudPhotoUrl}
        streakDays={props.streakDays}
        streakProfile={props.streakProfile}
        theme={props.settings.theme}
        cloudEmail={props.cloudEmail}
        cloudSyncStatus={props.cloudSyncStatus}
        isGuestMode={props.isGuestMode}
        demoModeEnabled={props.demoModeEnabled}
        isAuthBusy={props.isAuthBusy}
        onBindGoogle={props.onBindGoogle}
        onSignInGoogle={props.onSignInGoogle}
        onSignOutCloud={props.onSignOutCloud}
        onExitGuestToLogin={props.onExitGuestToLogin}
        onToggleDemoMode={props.onToggleDemoMode}
        onBack={() => onChangeSection('hub')}
        onOpenStreak={props.onOpenStreak}
        onOpenShareReport={props.onOpenShareReport}
        onUpdateProfile={props.onUpdateProfile}
        onTogglePinnedBadge={props.onTogglePinnedBadge}
      />
      </Suspense>
    );
  }

  if (activeSection === 'assets') {
    const creditCardDebtTotal = props.wallets.reduce(
      (sum, w) => (w.type === 'credit' ? sum + Math.max(0, w.balance) : sum),
      0
    );
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
        <AssetsView
          assets={props.assets}
          walletTotalBalance={props.totalWalletBalance}
          totalDebt={props.debtSummary.totalHutang + creditCardDebtTotal}
          shortcuts={props.shortcuts}
          theme={props.settings.theme}
          isBalanceHidden={props.isBalanceHidden}
          onBack={() => onChangeSection('hub')}
          onAddAsset={props.onAddAsset}
          onUpdateAsset={props.onUpdateAsset}
          onDeleteAsset={props.onDeleteAsset}
          onTogglePin={props.onToggleFeatureShortcut}
        />
      </Suspense>
    );
  }

  if (activeSection === 'calendar') {
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
        <CalendarView
          transactions={props.transactions}
          recurringItems={props.recurringItems}
          wallets={props.wallets}
          shortcuts={props.shortcuts}
          theme={props.settings.theme}
          isBalanceHidden={props.isBalanceHidden}
          onBack={() => onChangeSection('hub')}
          onSelectTransaction={props.onSelectTransaction}
          onAddTransactionForDate={props.onAddTransactionForDate}
          onTogglePin={props.onToggleFeatureShortcut}
        />
      </Suspense>
    );
  }

  if (activeSection === 'settings') {
    return (
      <Suspense fallback={<ScreenListSkeleton theme={props.settings.theme} />}>
      <SettingsView
        profile={props.profile}
        settings={props.settings}
        showTicker={props.showTicker}
        budgetCategoryCount={props.categoryBudgetProgress.length}
        shortcutsCount={props.shortcuts.length}
        notificationSync={props.notificationSync}
        cloudEmail={props.cloudEmail}
        cloudPhotoUrl={props.cloudPhotoUrl}
        cloudSyncStatus={props.cloudSyncStatus}
        isGuestMode={props.isGuestMode}
        demoModeEnabled={props.demoModeEnabled}
        isAuthBusy={props.isAuthBusy}
        onBindGoogle={props.onBindGoogle}
        onSignInGoogle={props.onSignInGoogle}
        onSignOutCloud={props.onSignOutCloud}
        onExitGuestToLogin={props.onExitGuestToLogin}
        onToggleDemoMode={props.onToggleDemoMode}
        onBack={() => onChangeSection('hub')}
        onOpenProfile={() => onChangeSection('profile')}
        onOpenBudgeting={() => onChangeSection('budgeting')}
        onOpenSubscriptions={() => onChangeSection('subscriptions')}
        onOpenNotificationSettings={props.onOpenNotificationSettings}
        onOpenNotificationCapture={props.onOpenNotificationCapture}
        onOpenOnboarding={props.onOpenOnboarding}
        onOpenWidgets={() => props.onOpenWidgets?.()}
        onOpenShortcutsManager={props.onOpenShortcutsManager}
        onOpenKiraChat={props.onOpenSavvy}
        onOpenAiEntryMode={props.onOpenAiEntryMode}
        onOpenShareReport={props.onOpenShareReport}
        onExportCsvReport={props.onExportCsvReport}
        onUpdateProfile={props.onUpdateProfile}
        onToggleTicker={props.onToggleTicker}
        onUpdateSettings={props.onUpdateSettings}
        onLockNow={props.onLockNow}
        onExportBackup={props.onExportBackup}
        onImportBackup={props.onImportBackup}
        onResetAll={props.onResetPrototype}
      />
      </Suspense>
    );
  }

  const activeRecurringExpenses = props.recurringItems.filter(
    (i) => i.isActive && i.type === 'expense'
  );
  const activeRecurringTotal = activeRecurringExpenses.reduce((s, i) => s + i.amount, 0);
  const totalSavedGoals = props.savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTargetGoals = props.savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
  const goalsPct =
    totalTargetGoals > 0 ? Math.min(100, Math.round((totalSavedGoals / totalTargetGoals) * 100)) : 0;

  const totalBudgetSpent = props.categoryBudgetProgress.reduce((s, c) => s + c.spent, 0);
  const budgetPct =
    props.monthlyBudget > 0 ? Math.round((totalBudgetSpent / props.monthlyBudget) * 100) : 0;
  const attentionCount = props.categoryBudgetProgress.filter((c) => c.status !== 'safe').length;
  const debtSplit = computeDebtRatioSplit(
    props.debtSummary.totalHutang,
    props.debtSummary.totalPiutang
  );
  const assetPortfolio = computeAssetPortfolioSummary(props.assets);
  const todayShortLabel = formatShortDateKey(getLocalTodayDateKey());

  const surface = getThemeSurfaceTokens(props.settings.theme);
  const t = getTranslations(props.settings.language);
  const isEn = props.settings.language === 'English';

  const toolCardCls = surface.isDarkSheet
    ? 'border border-white/[0.08] bg-[#191D13] hover:bg-[#202518]'
    : 'border border-neutral-200/80 bg-white hover:bg-neutral-50 shadow-2xs';

  const toolIconCls = surface.isDarkSheet
    ? 'bg-white/[0.08] text-saku-lime'
    : 'bg-[#0E1109] text-saku-lime';

  return (
    <div className="flex flex-col w-full flex-1 lg:mx-auto lg:max-w-5xl">
      {/* Top Identity Strip aligned identically to HeaderBar across tabs */}
      <div className="flex items-center justify-between gap-3 px-5 lg:px-6 pt-safe lg:pt-5 pb-3.5">
        <button
          type="button"
          onClick={() => onChangeSection('profile')}
          data-testid="more-open-profile"
          className="flex min-h-[44px] items-center gap-3 text-left min-w-0"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-saku-lime text-base font-extrabold text-[var(--saku-accent-fg)] shadow-sm">
            {props.cloudPhotoUrl && !avatarImgError ? (
              <img
                src={props.cloudPhotoUrl}
                alt={props.profile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              props.profile.avatarInitial
            )}
          </div>
          <div className="min-w-0">
            <h1 className={`truncate text-lg font-extrabold leading-tight ${surface.topTitleText}`}>
              {props.profile.name}
            </h1>
            <p className={`truncate text-xs font-medium ${surface.topMutedText}`}>
              {t.more.viewProfile}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={props.onOpenStreak}
            aria-label={isEn ? `Logging streak ${props.streakDays} days` : `Streak ${props.streakDays} hari`}
            className={`flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition-colors active:scale-95 ${surface.headerButton}`}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-saku-lime/20">
              <Flame
                className={`h-3.5 w-3.5 fill-current ${
                  surface.isLight ? 'text-[var(--saku-accent-light-ink)]' : 'text-saku-lime'
                }`}
              />
            </span>
            <span className="tabular-nums">{props.streakDays}</span>
            <span className={`text-xs font-medium ${surface.topMutedText}`}>
              {isEn ? 'days' : 'hari'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSection('settings')}
            data-testid="more-open-settings"
            aria-label={isEn ? 'Open Settings' : 'Buka Pengaturan'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors active:scale-95 ${surface.headerButton}`}
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Main Sheet */}
      <div
        className={`flex-1 w-full rounded-t-[30px] lg:rounded-[30px] px-5 lg:px-6 pt-3 pb-[calc(104px+env(safe-area-inset-bottom,0px))] lg:pb-28 ${surface.sheet}`}
      >
        <div className="flex justify-center pb-2.5 lg:hidden">
          <div
            className={`h-1 w-9 rounded-full ${surface.isDarkSheet ? 'bg-white/20' : 'bg-neutral-200'}`}
            aria-hidden="true"
          />
        </div>

        {/* Compact 3-Column Smart Quick Modules */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {props.onOpenSavvy && (
            <button
              type="button"
              onClick={props.onOpenSavvy}
              data-testid="more-open-savvy"
              className="relative overflow-hidden flex min-h-[92px] flex-col justify-between rounded-[20px] bg-[#14170F] p-3 text-left text-white shadow-sm transition-transform active:scale-[0.98] ring-1 ring-white/[0.08]"
            >
              <SubtleCardMotif variant={0} />
              <div className="relative z-10 flex w-full items-center justify-between gap-1">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-saku-lime text-[var(--saku-accent-fg)]">
                  <Sparkles className="h-4 w-4 stroke-[2.3]" />
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-saku-lime" />
              </div>
              <div className="relative z-10 mt-2 min-w-0 w-full">
                <p className="truncate text-[13px] font-extrabold leading-tight">Kira AI</p>
                <p className="mt-0.5 truncate text-[11px] text-[#9EA496]">
                  {isEn ? 'Voice & receipt' : 'Suara & struk'}
                </p>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={props.onOpenEmoneyScan}
            data-testid="more-open-emoney"
            className="relative overflow-hidden flex min-h-[92px] flex-col justify-between rounded-[20px] bg-[#1A1D14] p-3 text-left text-white shadow-sm transition-transform active:scale-[0.98] ring-1 ring-white/[0.08]"
          >
            <SubtleCardMotif variant={1} />
            <div className="relative z-10 flex w-full items-center justify-between gap-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-saku-lime">
                <Nfc className="h-4 w-4 stroke-[2.3]" />
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-saku-lime" />
            </div>
            <div className="relative z-10 mt-2 min-w-0 w-full">
              <p className="truncate text-[13px] font-extrabold leading-tight">e-Money</p>
              <p className="mt-0.5 truncate text-[11px] text-[#9EA496]">
                {isEn ? 'Tap NFC card' : 'Tempel NFC'}
              </p>
            </div>
          </button>

          {props.onOpenSplitBill && (
            <button
              type="button"
              onClick={props.onOpenSplitBill}
              data-testid="more-open-split-bill"
              className="relative overflow-hidden flex min-h-[92px] flex-col justify-between rounded-[20px] bg-[#1A1D14] p-3 text-left text-white shadow-sm transition-transform active:scale-[0.98] ring-1 ring-white/[0.08]"
            >
              <SubtleCardMotif variant={2} />
              <div className="relative z-10 flex w-full items-center justify-between gap-1">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-saku-lime">
                  <Users className="h-4 w-4 stroke-[2.2]" />
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-saku-lime" />
              </div>
              <div className="relative z-10 mt-2 min-w-0 w-full">
                <p className="truncate text-[13px] font-extrabold leading-tight">
                  {isEn ? 'Split Bill' : 'Patungan'}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#9EA496]">
                  {isEn ? 'Split & track' : 'Bagi tagihan'}
                </p>
              </div>
            </button>
          )}
        </div>

        {/* Finance Bento Modules Grid */}
        <div className="mt-4">
          <h2 className={`mb-2.5 text-xs font-bold tracking-wide ${surface.secondaryText}`}>
            {t.more.toolsHeading}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {/* Budgeting Bento */}
            <button
              type="button"
              data-testid="more-card-budgeting"
              onClick={() => onChangeSection('budgeting')}
              className={`relative overflow-hidden flex flex-col justify-between rounded-[20px] p-3.5 text-left transition-all active:scale-[0.985] min-h-[116px] ${toolCardCls}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toolIconCls}`}>
                  <Gauge className="h-4.5 w-4.5" />
                </span>
                <span
                  className={`font-display text-sm font-extrabold tabular-nums ${
                    budgetPct >= 100
                      ? 'text-[#F26D6D]'
                      : budgetPct >= 80
                        ? 'text-amber-400'
                        : surface.accentTextOnSurface
                  }`}
                >
                  {budgetPct}%
                </span>
              </div>

              <div className="mt-2.5 w-full">
                <p className={`truncate text-[14px] font-extrabold leading-tight ${surface.primaryText}`}>
                  {t.more.budgeting}
                </p>
                <p className={`mt-0.5 truncate text-[11px] tabular-nums ${surface.secondaryText}`}>
                  {props.categoryBudgetProgress.length} {isEn ? 'items' : 'pos'} ·{' '}
                  {attentionCount > 0
                    ? `${attentionCount} ${isEn ? 'watch' : 'pantau'}`
                    : isEn
                      ? 'All safe'
                      : 'Semua aman'}
                </p>
                <div className="mt-2 flex h-4 w-full items-center">
                  <div
                    className={`h-1.5 w-full overflow-hidden rounded-full ${
                      surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-100'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full ${
                        budgetPct >= 100
                          ? 'bg-[#F26D6D]'
                          : budgetPct >= 80
                            ? 'bg-amber-400'
                            : 'bg-saku-lime'
                      }`}
                      style={{ width: `${Math.min(100, budgetPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            </button>

            {/* Rutin & Cicilan Bento */}
            <button
              type="button"
              data-testid="more-card-subscriptions"
              onClick={() => onChangeSection('subscriptions')}
              className={`relative overflow-hidden flex flex-col justify-between rounded-[20px] p-3.5 text-left transition-all active:scale-[0.985] min-h-[116px] ${toolCardCls}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toolIconCls}`}>
                  <Repeat className="h-4.5 w-4.5" />
                </span>
                <span className={`text-xs font-bold tabular-nums ${surface.secondaryText}`}>
                  {activeRecurringExpenses.length} {isEn ? 'active' : 'aktif'}
                </span>
              </div>

              <div className="mt-2.5 w-full">
                <p className={`truncate text-[14px] font-extrabold leading-tight ${surface.primaryText}`}>
                  {t.more.subscriptions}
                </p>
                <p className={`mt-0.5 truncate text-[11px] tabular-nums ${surface.secondaryText}`}>
                  {formatIDR(activeRecurringTotal)}
                  {isEn ? '/mo' : '/bln'}
                </p>
                <div className={`mt-2 flex h-4 items-center gap-1 text-[11px] font-medium ${surface.secondaryText}`}>
                  <AppIcon
                    icon={props.recurringItems[0]?.emoji}
                    fallback="repeat"
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span className="truncate">
                    {props.recurringItems[0]?.title ??
                      (isEn ? 'Manage bills & loans' : 'Atur tagihan & KPR')}
                  </span>
                </div>
              </div>
            </button>

            {/* Target Tabungan Bento */}
            <button
              type="button"
              data-testid="more-card-targets"
              onClick={() => onChangeSection('targets')}
              className={`relative overflow-hidden flex flex-col justify-between rounded-[20px] p-3.5 text-left transition-all active:scale-[0.985] min-h-[116px] ${toolCardCls}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toolIconCls}`}>
                  <Target className="h-4.5 w-4.5" />
                </span>
                <span className={`font-display text-sm font-extrabold tabular-nums ${surface.accentTextOnSurface}`}>
                  {goalsPct}%
                </span>
              </div>

              <div className="mt-2.5 w-full">
                <p className={`truncate text-[14px] font-extrabold leading-tight ${surface.primaryText}`}>
                  {t.more.targets}
                </p>
                <p className={`mt-0.5 truncate w-full text-[11px] tabular-nums ${surface.secondaryText}`}>
                  {formatIDR(totalSavedGoals)}
                </p>
                <div className="mt-2 flex h-4 w-full items-center">
                  <div
                    className={`h-1.5 w-full overflow-hidden rounded-full ${
                      surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-100'
                    }`}
                  >
                    <div
                      className="h-full rounded-full bg-saku-lime"
                      style={{ width: `${goalsPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </button>

            {/* Hutang & Piutang Bento */}
            <button
              type="button"
              data-testid="more-card-debts"
              onClick={() => onChangeSection('debts')}
              className={`relative overflow-hidden flex flex-col justify-between rounded-[20px] p-3.5 text-left transition-all active:scale-[0.985] min-h-[116px] ${toolCardCls}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toolIconCls}`}>
                  <Handshake className="h-4.5 w-4.5" />
                </span>
                <span className={`text-xs font-bold tabular-nums ${surface.secondaryText}`}>
                  {props.debtSummary.activeCount} {isEn ? 'active' : 'aktif'}
                </span>
              </div>

              <div className="mt-2.5 w-full">
                <p className={`truncate text-[14px] font-extrabold leading-tight ${surface.primaryText}`}>
                  {t.more.debts}
                </p>
                <p
                  className={`mt-0.5 truncate text-[11px] font-semibold tabular-nums ${
                    debtSplit.netPosition >= 0 ? surface.accentTextOnSurface : 'text-[#F26D6D]'
                  }`}
                >
                  Net {formatIDR(debtSplit.netPosition, { showSign: true })}
                </p>
                <div className="mt-2 flex h-4 w-full items-center">
                  <div
                    className={`flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full ${
                      surface.isDarkSheet ? 'bg-white/10' : 'bg-neutral-100'
                    }`}
                  >
                    {props.debtSummary.totalHutang + props.debtSummary.totalPiutang > 0 && (
                      <>
                        <div
                          style={{ width: `${debtSplit.hutangPct}%` }}
                          className="h-full rounded-l-full bg-[#F26D6D]"
                        />
                        <div
                          style={{ width: `${debtSplit.piutangPct}%` }}
                          className="h-full rounded-r-full bg-saku-lime"
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            </button>

            {/* Aset & Kekayaan Bento */}
            <button
              type="button"
              data-testid="more-card-assets"
              onClick={() => onChangeSection('assets')}
              className={`relative overflow-hidden flex flex-col justify-between rounded-[20px] p-3.5 text-left transition-all active:scale-[0.985] min-h-[116px] ${toolCardCls}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toolIconCls}`}>
                  <Gem className="h-4.5 w-4.5" />
                </span>
                <span
                  className={`font-display text-xs font-extrabold tabular-nums ${
                    assetPortfolio.totalGainPercent >= 0
                      ? surface.accentTextOnSurface
                      : 'text-[#F26D6D]'
                  }`}
                >
                  {assetPortfolio.totalGainPercent >= 0 ? '+' : ''}
                  {assetPortfolio.totalGainPercent.toFixed(1)}%
                </span>
              </div>

              <div className="mt-2.5 w-full">
                <p className={`truncate text-[14px] font-extrabold leading-tight ${surface.primaryText}`}>
                  {t.more.assets}
                </p>
                <p className={`mt-0.5 truncate text-[11px] tabular-nums ${surface.secondaryText}`}>
                  {props.isBalanceHidden
                    ? 'Rp ••••••'
                    : formatIDR(assetPortfolio.totalCurrentValue)}
                </p>
                <p className={`mt-2 flex h-4 items-center truncate text-[11px] font-medium ${surface.secondaryText}`}>
                  {assetPortfolio.assetCount} {isEn ? 'assets · Net worth' : 'aset · Nilai bersih'}
                </p>
              </div>
            </button>

            {/* Kalender Keuangan Bento */}
            <button
              type="button"
              data-testid="more-card-calendar"
              onClick={() => onChangeSection('calendar')}
              className={`relative overflow-hidden flex flex-col justify-between rounded-[20px] p-3.5 text-left transition-all active:scale-[0.985] min-h-[116px] ${toolCardCls}`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${toolIconCls}`}>
                  <CalendarDays className="h-4.5 w-4.5" />
                </span>
                <span className={`text-xs font-bold tabular-nums ${surface.secondaryText}`}>
                  {todayShortLabel}
                </span>
              </div>

              <div className="mt-2.5 w-full">
                <p className={`truncate text-[14px] font-extrabold leading-tight ${surface.primaryText}`}>
                  {t.more.calendar}
                </p>
                <p className={`mt-0.5 truncate text-[11px] tabular-nums ${surface.secondaryText}`}>
                  {props.transactions.length} {isEn ? 'transactions' : 'transaksi tercatat'}
                </p>
                <p className={`mt-2 flex h-4 items-center truncate text-[11px] font-medium ${surface.secondaryText}`}>
                  {isEn ? 'Cash flow & schedules' : 'Arus kas & jadwal rutin'}
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
