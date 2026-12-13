export type NavTab = 'home' | 'wallets' | 'analytics' | 'more';

export type TransactionType = 'expense' | 'income' | 'transfer';

export type WalletType = 'bank' | 'ewallet' | 'cash' | 'card' | 'credit';

export type WalletCardDesignId =
  | 'default'
  | 'mandiri'
  | 'bca'
  | 'blu'
  | 'bri'
  | 'bni'
  | 'bsi'
  | 'cimb'
  | 'jago'
  | 'seabank'
  | 'jenius'
  | 'krom'
  | 'aladin'
  | 'superbank'
  | 'neobank'
  | 'allobank'
  | 'hibank'
  | 'bankraya'
  | 'gopay'
  | 'ovo'
  | 'dana'
  | 'shopeepay'
  | 'linkaja'
  | 'astrapay'
  | 'isaku'
  | 'custom';

export type WalletCardPattern = 'none' | 'waves' | 'stripes' | 'dots' | 'mesh';

export type WalletCardBadge = 'none' | 'GPN' | 'VISA' | 'Mastercard' | 'QRIS' | 'AMEX' | 'JCB';

export type WalletPhotoOverlayMode = 'balance-only' | 'photo-only' | 'full';

export interface WalletCardCustomization {
  cardTemplateId?: string;
  colorStart?: string;
  colorEnd?: string;
  pattern?: WalletCardPattern;
  showChip?: boolean;
  showContactless?: boolean;
  networkBadge?: WalletCardBadge;
  customImage?: string;
  imageOverlayOpacity?: number;
  photoOverlayMode?: WalletPhotoOverlayMode;
}

export interface Wallet {
  id: string;
  name: string;
  shortName: string;
  type: WalletType;
  balance: number;
  accentColor: string;
  cardGradient: string;
  textColor: 'light' | 'dark';
  cardNumberLast4?: string;
  monthlyIn: number;
  monthlyOut: number;
  emoji: string;
  cardDesign?: WalletCardDesignId;
  cardCustom?: WalletCardCustomization;
  creditLimit?: number;
  statementDay?: number;
  dueDay?: number;
}

export interface Category {
  id: string;
  label: string;
  emoji: string;
  type: 'expense' | 'income';
  budgetLimit?: number;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  categoryLabel: string;
  categoryEmoji: string;
  walletId: string;
  walletName: string;
  walletColor: string;
  toWalletId?: string;
  toWalletName?: string;
  dateISO: string; // YYYY-MM-DDTHH:mm:ss
  note?: string;
  includeInReport: boolean;
}

export interface MarketRate {
  pair: string;
  value: string;
}

export interface MonthlySummary {
  totalBalance: number;
  monthlyExpense: number;
  monthlyIncome: number;
  monthlyBudget: number;
  previousMonthDelta: number;
  dailySafeSpend: number;
  netWorth: number;
  totalCreditDebt?: number;
}

export type HomeShortcutAction =
  | 'transaction_preset'
  | 'open_income'
  | 'open_analytics'
  | 'open_wallets'
  | 'open_budgeting'
  | 'open_subscriptions'
  | 'open_targets'
  | 'open_debts'
  | 'open_assets'
  | 'open_calendar'
  | 'open_split_bill'
  | 'open_emoney'
  | 'open_savvy'
  | 'open_ai_input';

export interface TransactionPrefill {
  type: TransactionType;
  amount?: number;
  categoryId?: string;
  walletId?: string;
  toWalletId?: string;
  title?: string;
  dateISO?: string;
}

export interface HomeShortcut {
  id: string;
  label: string;
  emoji: string;
  action: HomeShortcutAction;
  preset?: TransactionPrefill;
  isCustom?: boolean;
}

export type MoreSection =
  | 'hub'
  | 'budgeting'
  | 'subscriptions'
  | 'targets'
  | 'debts'
  | 'assets'
  | 'calendar'
  | 'profile'
  | 'settings';

export type AssetCategory =
  | 'gold'
  | 'investment'
  | 'deposit'
  | 'property'
  | 'vehicle'
  | 'crypto'
  | 'collectible';

export interface AssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  emoji: string;
  purchaseValue: number;
  currentValue: number;
  acquiredDateISO?: string;
  quantityLabel?: string;
  note?: string;
}

export type RecurringCycle = 'Bulanan' | 'Akhir Bulan' | 'Mingguan' | 'Tahunan';

export interface RecurringItem {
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
  autoLog?: boolean;
  cardColor?: string;
  kindTag?: 'rutin' | 'cicilan' | 'pinjaman';
  totalInstallments?: number;
  paidInstallments?: number;
  note?: string;
  historyDates?: string[];
}

export interface SavingsGoal {
  id: string;
  title: string;
  emoji: string;
  targetAmount: number;
  currentAmount: number;
  deadlineLabel: string;
  accentColor: string;
}

export interface DebtRecord {
  id: string;
  person: string;
  kind: 'hutang' | 'piutang';
  amount: number;
  dueDateLabel: string;
  note?: string;
  isSettled: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarInitial: string;
  longestStreak: number;
  pinnedBadges: [string | null, string | null, string | null];
}

export type AppThemeMode = 'light' | 'duotone' | 'dark';
export type AppAccentColor = 'lime' | 'emerald' | 'sky' | 'amber' | 'violet';
export type AppAnimationLevel = 'off' | 'fast' | 'full';
export type NavbarStyle = 'default' | 'glass';
export type AppCornerRadius = 'sharp' | 'balanced' | 'rounded' | 'pill';
export type LiquidGlassBlur = 'soft' | 'medium' | 'deep';
export type LiquidGlassFrost = 'clear' | 'balanced' | 'frosted';
export type LiquidGlassTint = 'neutral' | 'accent';
export type UiDensity = 'compact' | 'comfortable' | 'spacious';
export type UiFontScale = 'small' | 'default' | 'large';
export type AppLockMethod = 'biometric' | 'pin' | 'pattern';
export type WidgetThemeMode = 'light' | 'dark';
export type WidgetSize = 'small' | 'medium' | 'large';

export interface LiquidGlassConfig {
  blur: LiquidGlassBlur;
  frost: LiquidGlassFrost;
  tint: LiquidGlassTint;
  sheen: boolean;
  surfaces: boolean;
}

export interface UiDisplayPrefs {
  density: UiDensity;
  fontScale: UiFontScale;
  ambientGlow: boolean;
  cardMotif: boolean;
}

export interface AppSettings {
  theme: AppThemeMode;
  accentColor: AppAccentColor;
  language: 'Indonesia' | 'English';
  currency: 'IDR' | 'USD' | 'SGD';
  showTicker: boolean;
  tickerMoving: boolean;
  navbarStyle: NavbarStyle;
  animationLevel: AppAnimationLevel;
  cycleStartDay: number;
  budgetWarning: boolean;
  appLockEnabled: boolean;
  appLockMethod?: AppLockMethod;
  remindersEnabled: boolean;
  reminderLeadDays?: 1 | 3 | 7;
  hapticsEnabled?: boolean;
  notifDebts?: boolean;
  notifInvestments?: boolean;
  notifWeeklySummary?: boolean;
  widgetTheme?: WidgetThemeMode;
  pinnedWidgetIds?: string;
  showCardDetails?: boolean;
  cornerRadius?: AppCornerRadius;
  glassStyle?: string;
  uiPrefs?: string;
}

export interface EmoneyCardScan {
  provider: string;
  cardNumber: string;
  balance: number;
  lastUpdated: string;
  accentGradient: string;
}



