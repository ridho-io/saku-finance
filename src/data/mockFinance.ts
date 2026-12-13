import type {
  AppSettings,
  AssetItem,
  Category,
  DebtRecord,
  HomeShortcut,
  MarketRate,
  RecurringItem,
  SavingsGoal,
  Transaction,
  UserProfile,
  Wallet,
} from '../types/finance';
import {
  formatShortDateKey,
  getDaysInMonth,
  getLocalMonthName,
  getLocalTodayDateKey,
  shiftDateKeyDays,
} from '../utils/datePicker';

function buildRelativeDateTimeISO(dayOffset: number, timeHMS: string): string {
  const dateKey = shiftDateKeyDays(getLocalTodayDateKey(), dayOffset);
  return `${dateKey}T${timeHMS}`;
}

function buildMonthDayISO(monthOffset: number, preferredDay: number): string {
  const now = new Date();
  const dt = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const maxDay = getDaysInMonth(dt.getFullYear(), dt.getMonth());
  const day = Math.min(Math.max(1, preferredDay), maxDay);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(day)}`;
}

const currentMonthName = getLocalMonthName(new Date().getMonth(), 'Indonesia', false);

export const INITIAL_BUDGET_LIMIT = 4500000;

export const INITIAL_SHORTCUTS: HomeShortcut[] = [
  {
    id: 'sc-income',
    label: 'Masuk',
    emoji: 'cash',
    action: 'open_income',
  },
  {
    id: 'sc-ai-input',
    label: 'Catat AI',
    emoji: 'sparkles',
    action: 'open_ai_input',
  },
  {
    id: 'sc-coffee',
    label: 'Kopi',
    emoji: 'coffee',
    action: 'transaction_preset',
    preset: {
      type: 'expense',
      amount: 25000,
      categoryId: 'coffee',
      walletId: 'gopay',
      title: 'Kopi',
    },
  },
  {
    id: 'sc-food',
    label: 'Makan',
    emoji: 'food',
    action: 'transaction_preset',
    preset: {
      type: 'expense',
      amount: 35000,
      categoryId: 'food',
      walletId: 'seabank',
      title: 'Makan',
    },
  },
  {
    id: 'sc-transport',
    label: 'Transport',
    emoji: 'train',
    action: 'transaction_preset',
    preset: {
      type: 'expense',
      amount: 15000,
      categoryId: 'transport',
      walletId: 'bca',
      title: 'Transportasi',
    },
  },
  {
    id: 'sc-emoney',
    label: 'e-Money',
    emoji: 'card',
    action: 'open_emoney',
  },
  {
    id: 'sc-analytics',
    label: 'Anggaran',
    emoji: 'chart',
    action: 'open_analytics',
  },
];

export const MARKET_RATES: MarketRate[] = [
  { pair: 'USD/IDR', value: 'Rp 18.410' },
  { pair: 'SGD/IDR', value: 'Rp 14.239' },
  { pair: 'EUR/IDR', value: 'Rp 20.004' },
  { pair: 'JPY/IDR', value: 'Rp 115' },
  { pair: 'AUD/IDR', value: 'Rp 12.122' },
  { pair: 'XAU/gr', value: 'Rp 2.229.359' },
  { pair: 'XAG/oz', value: 'Rp 843.297' },
  { pair: 'BTC/IDR', value: 'Rp 884.810.502' },
];

export const INITIAL_WALLETS: Wallet[] = [
  {
    id: 'mandiri',
    name: 'Mandiri Debit Gold',
    shortName: 'Mandiri',
    type: 'bank',
    balance: 6450000,
    accentColor: '#EAB308',
    cardGradient: 'linear-gradient(135deg, #F5E293 0%, #D9AC3E 52%, #8F681E 100%)',
    textColor: 'light',
    monthlyIn: 8500000,
    monthlyOut: 1420000,
    emoji: 'bank',
    cardDesign: 'mandiri',
    cardCustom: {
      cardTemplateId: 'mandiri-debit-gpn-gold',
      pattern: 'none',
      showChip: false,
      showContactless: false,
      networkBadge: 'GPN',
    },
  },
  {
    id: 'bca',
    name: 'BCA Tahapan Xpresi',
    shortName: 'BCA',
    type: 'bank',
    balance: 4820000,
    accentColor: '#22C55E',
    cardGradient: 'linear-gradient(135deg, #1E5CE6 0%, #0E3496 66%, #071E5E 100%)',
    textColor: 'light',
    monthlyIn: 2500000,
    monthlyOut: 840000,
    emoji: 'card',
    cardDesign: 'bca',
    cardCustom: {
      cardTemplateId: 'bca-xpresi-blue',
      pattern: 'none',
      showChip: false,
      showContactless: false,
      networkBadge: 'Mastercard',
    },
  },
  {
    id: 'blu',
    name: 'blu by BCA Digital',
    shortName: 'blu',
    type: 'bank',
    balance: 2350000,
    accentColor: '#06B6D4',
    cardGradient: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 60%, #0369A1 100%)',
    textColor: 'light',
    monthlyIn: 1000000,
    monthlyOut: 250000,
    emoji: 'gem',
    cardDesign: 'blu',
    cardCustom: {
      cardTemplateId: 'blu-digital',
      pattern: 'none',
      showChip: false,
      showContactless: false,
      networkBadge: 'Mastercard',
    },
  },
  {
    id: 'seabank',
    name: 'SeaBank',
    shortName: 'SeaBank',
    type: 'bank',
    balance: 890000,
    accentColor: '#F97316',
    cardGradient: 'linear-gradient(135deg, #FF7A18 0%, #EE4D2D 55%, #B82914 100%)',
    textColor: 'light',
    monthlyIn: 500000,
    monthlyOut: 310000,
    emoji: 'waves',
    cardDesign: 'seabank',
    cardCustom: {
      cardTemplateId: 'seabank-main',
      pattern: 'waves',
      showChip: false,
      showContactless: false,
      networkBadge: 'none',
    },
  },
  {
    id: 'gopay',
    name: 'GoPay & Tunai',
    shortName: 'GoPay',
    type: 'ewallet',
    balance: 340000,
    accentColor: '#00AED6',
    cardGradient: 'linear-gradient(135deg, #00B4DC 0%, #00779C 55%, #003A4F 100%)',
    textColor: 'light',
    monthlyIn: 600000,
    monthlyOut: 430000,
    emoji: 'phone',
    cardDesign: 'gopay',
    cardCustom: {
      cardTemplateId: 'gopay-main',
      pattern: 'waves',
      showChip: false,
      showContactless: false,
      networkBadge: 'none',
    },
  },
];

export const CATEGORIES: Category[] = [
  { id: 'food', label: 'Makanan', emoji: 'food', type: 'expense', budgetLimit: 1800000 },
  { id: 'transport', label: 'Transportasi', emoji: 'car', type: 'expense', budgetLimit: 700000 },
  { id: 'bills', label: 'Tagihan', emoji: 'bills', type: 'expense', budgetLimit: 1000000 },
  { id: 'shopping', label: 'Belanja', emoji: 'bag', type: 'expense', budgetLimit: 600000 },
  { id: 'entertainment', label: 'Hiburan', emoji: 'film', type: 'expense', budgetLimit: 400000 },
  { id: 'coffee', label: 'Kopi & Camilan', emoji: 'coffee', type: 'expense', budgetLimit: 350000 },
  { id: 'salary', label: 'Gaji', emoji: 'salary', type: 'income' },
  { id: 'freelance', label: 'Proyek Lepas', emoji: 'sparkles', type: 'income' },
  { id: 'cashback', label: 'Cashback & Bunga', emoji: 'coins', type: 'income' },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    title: 'UENA Mie Chili Oil',
    amount: 38000,
    type: 'expense',
    categoryId: 'food',
    categoryLabel: 'Makanan',
    categoryEmoji: 'food',
    walletId: 'seabank',
    walletName: 'SeaBank',
    walletColor: '#F97316',
    dateISO: buildRelativeDateTimeISO(0, '09:15:00'),
    note: 'Makan siang cepat',
    includeInReport: true,
  },
  {
    id: 'tx-2',
    title: 'Kopi Kenangan Mantan',
    amount: 24000,
    type: 'expense',
    categoryId: 'coffee',
    categoryLabel: 'Kopi & Camilan',
    categoryEmoji: 'coffee',
    walletId: 'gopay',
    walletName: 'GoPay',
    walletColor: '#10B981',
    dateISO: buildRelativeDateTimeISO(0, '07:52:00'),
    includeInReport: true,
  },
  {
    id: 'tx-3',
    title: 'MRT Bundaran HI — Blok M',
    amount: 14000,
    type: 'expense',
    categoryId: 'transport',
    categoryLabel: 'Transportasi',
    categoryEmoji: 'train',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: buildRelativeDateTimeISO(-1, '18:30:00'),
    includeInReport: true,
  },
  {
    id: 'tx-4',
    title: 'Gaji Bulanan',
    amount: 8500000,
    type: 'income',
    categoryId: 'salary',
    categoryLabel: 'Gaji',
    categoryEmoji: 'salary',
    walletId: 'mandiri',
    walletName: 'Mandiri',
    walletColor: '#EAB308',
    dateISO: buildRelativeDateTimeISO(-1, '09:00:00'),
    note: `Payroll ${currentMonthName}`,
    includeInReport: true,
  },
  {
    id: 'tx-5',
    title: 'Cicilan — Tokopedia Card',
    amount: 420000,
    type: 'expense',
    categoryId: 'bills',
    categoryLabel: 'Tagihan',
    categoryEmoji: 'bills',
    walletId: 'mandiri',
    walletName: 'Mandiri',
    walletColor: '#EAB308',
    dateISO: buildRelativeDateTimeISO(-3, '14:20:00'),
    includeInReport: true,
  },
  {
    id: 'tx-6',
    title: 'Top Up Saldo GoPay',
    amount: 250000,
    type: 'transfer',
    categoryId: 'transfer',
    categoryLabel: 'Transfer',
    categoryEmoji: 'transfer',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    toWalletId: 'gopay',
    toWalletName: 'GoPay',
    dateISO: buildRelativeDateTimeISO(-3, '10:05:00'),
    includeInReport: false,
  },
  {
    id: 'tx-7',
    title: 'Belanja Mingguan Superindo',
    amount: 315000,
    type: 'expense',
    categoryId: 'shopping',
    categoryLabel: 'Belanja',
    categoryEmoji: 'cart',
    walletId: 'bca',
    walletName: 'BCA',
    walletColor: '#22C55E',
    dateISO: buildRelativeDateTimeISO(-4, '17:45:00'),
    includeInReport: true,
  },
  {
    id: 'tx-8',
    title: 'Langganan Musik & Cloud',
    amount: 89000,
    type: 'expense',
    categoryId: 'entertainment',
    categoryLabel: 'Hiburan',
    categoryEmoji: 'film',
    walletId: 'blu',
    walletName: 'blu',
    walletColor: '#06B6D4',
    dateISO: buildRelativeDateTimeISO(-5, '11:10:00'),
    includeInReport: true,
  },
];

export const INITIAL_RECURRING: RecurringItem[] = [
  {
    id: 'rec-1',
    title: 'Internet Rumah & Wi-Fi',
    amount: 349000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: shiftDateKeyDays(getLocalTodayDateKey(), 3),
    categoryId: 'bills',
    walletId: 'bca',
    emoji: 'wifi',
    isActive: true,
    autoLog: false,
    cardColor: '#EF4444',
    kindTag: 'rutin',
    historyDates: [buildMonthDayISO(-1, 10)],
  },
  {
    id: 'rec-2',
    title: 'Spotify & Google One',
    amount: 89000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: shiftDateKeyDays(getLocalTodayDateKey(), 1),
    categoryId: 'entertainment',
    walletId: 'blu',
    emoji: 'music',
    isActive: true,
    autoLog: true,
    cardColor: '#16A34A',
    kindTag: 'rutin',
    historyDates: [buildMonthDayISO(-1, 8)],
  },
  {
    id: 'rec-3',
    title: 'Gaji Bulanan',
    amount: 8500000,
    type: 'income',
    cycle: 'Bulanan',
    nextDueDateISO: buildMonthDayISO(0, 28),
    categoryId: 'salary',
    walletId: 'mandiri',
    emoji: 'salary',
    isActive: true,
    autoLog: false,
    cardColor: '#2563EB',
    kindTag: 'rutin',
    historyDates: [buildMonthDayISO(-1, 28)],
  },
  {
    id: 'rec-4',
    title: 'Cicilan Tokopedia Card',
    amount: 420000,
    type: 'expense',
    cycle: 'Bulanan',
    nextDueDateISO: shiftDateKeyDays(getLocalTodayDateKey(), 6),
    categoryId: 'bills',
    walletId: 'mandiri',
    emoji: 'card',
    isActive: true,
    autoLog: false,
    cardColor: '#EAB308',
    kindTag: 'cicilan',
    totalInstallments: 6,
    paidInstallments: 3,
    note: 'Cicilan 0% elektronik',
    historyDates: [buildMonthDayISO(-2, 13), buildMonthDayISO(-1, 13)],
  },
];

export const INITIAL_GOALS: SavingsGoal[] = [
  {
    id: 'goal-1',
    title: 'Dana Darurat 6 Bulan',
    emoji: 'shield',
    targetAmount: 30000000,
    currentAmount: 14850000,
    deadlineLabel: `Des ${new Date().getFullYear() + 1}`,
    accentColor: '#D2FC2B',
  },
  {
    id: 'goal-2',
    title: 'Liburan Akhir Tahun',
    emoji: 'plane',
    targetAmount: 8000000,
    currentAmount: 3200000,
    deadlineLabel: `Des ${new Date().getFullYear()}`,
    accentColor: '#38BDF8',
  },
];

export const INITIAL_DEBTS: DebtRecord[] = [
  {
    id: 'debt-1',
    person: 'Dimas Pratama',
    kind: 'piutang',
    amount: 350000,
    dueDateLabel: formatShortDateKey(shiftDateKeyDays(getLocalTodayDateKey(), 5), 'Indonesia', true),
    note: 'Patungan makan malam tim',
    isSettled: false,
  },
  {
    id: 'debt-2',
    person: 'Rina Kusuma',
    kind: 'hutang',
    amount: 125000,
    dueDateLabel: formatShortDateKey(shiftDateKeyDays(getLocalTodayDateKey(), 2), 'Indonesia', true),
    note: 'Tiket nonton & parkir',
    isSettled: false,
  },
];

export const INITIAL_ASSETS: AssetItem[] = [
  {
    id: 'asset-1',
    name: 'Emas Antam 5 Gram',
    category: 'gold',
    emoji: 'gold',
    purchaseValue: 6450000,
    currentValue: 7420000,
    quantityLabel: '5 gr',
    acquiredDateISO: buildMonthDayISO(-8, 12),
    note: 'Simpanan logam mulia fisik',
  },
  {
    id: 'asset-2',
    name: 'Reksa Dana Pasar Uang',
    category: 'investment',
    emoji: 'trend',
    purchaseValue: 5000000,
    currentValue: 5310000,
    quantityLabel: 'Bibit · RDPU',
    acquiredDateISO: buildMonthDayISO(-6, 5),
    note: 'Dana likuid hasil 5-6%/thn',
  },
  {
    id: 'asset-3',
    name: 'Motor Harian & Perlengkapan',
    category: 'vehicle',
    emoji: 'bike',
    purchaseValue: 18500000,
    currentValue: 15200000,
    quantityLabel: '1 unit',
    acquiredDateISO: buildMonthDayISO(-18, 20),
    note: 'Estimasi nilai jual kembali',
  },
];

export const INITIAL_PROFILE: UserProfile = {
  name: 'Romi Pratama',
  email: 'romi.codeio@gmail.com',
  avatarInitial: 'R',
  longestStreak: 14,
  pinnedBadges: ['badge-1', 'badge-7', null],
};

export const INITIAL_SETTINGS: AppSettings = {
  theme: 'dark',
  accentColor: 'lime',
  language: 'Indonesia',
  currency: 'IDR',
  showTicker: true,
  tickerMoving: true,
  navbarStyle: 'default',
  animationLevel: 'full',
  cycleStartDay: 1,
  budgetWarning: true,
  appLockEnabled: false,
  appLockMethod: 'biometric',
  remindersEnabled: true,
  reminderLeadDays: 1,
  hapticsEnabled: true,
  notifDebts: true,
  notifInvestments: true,
  notifWeeklySummary: true,
  widgetTheme: 'dark',
  pinnedWidgetIds: 'nw,sp,sf,nd',
  showCardDetails: true,
  cornerRadius: 'rounded',
  glassStyle: 'm|b|n|1|0',
  uiPrefs: 'c|d|1|1',
};

export const INITIAL_CLEAN_SHORTCUTS: HomeShortcut[] = [
  {
    id: 'sc-income',
    label: 'Masuk',
    emoji: 'cash',
    action: 'open_income',
  },
  {
    id: 'sc-ai-input',
    label: 'Catat AI',
    emoji: 'sparkles',
    action: 'open_ai_input',
  },
  {
    id: 'sc-coffee',
    label: 'Kopi',
    emoji: 'coffee',
    action: 'transaction_preset',
    preset: {
      type: 'expense',
      amount: 25000,
      categoryId: 'coffee',
      title: 'Kopi',
    },
  },
  {
    id: 'sc-food',
    label: 'Makan',
    emoji: 'food',
    action: 'transaction_preset',
    preset: {
      type: 'expense',
      amount: 35000,
      categoryId: 'food',
      title: 'Makan',
    },
  },
  {
    id: 'sc-emoney',
    label: 'e-Money',
    emoji: 'card',
    action: 'open_emoney',
  },
  {
    id: 'sc-analytics',
    label: 'Anggaran',
    emoji: 'chart',
    action: 'open_analytics',
  },
];

export interface CleanStarterSeed {
  profile: UserProfile;
  streakState: {
    streakDays: number;
    lastStreakDateYMD: string | null;
  };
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

export function buildCleanStarterSeed(user?: {
  name?: string | null;
  email?: string | null;
}): CleanStarterSeed {
  const cleanName = (user?.name ?? '').trim() || 'Pengguna Saku';
  const cleanEmail = (user?.email ?? '').trim();
  const initialChar = cleanName.charAt(0).toUpperCase() || 'S';

  return {
    profile: {
      name: cleanName,
      email: cleanEmail,
      avatarInitial: initialChar,
      longestStreak: 1,
      pinnedBadges: [null, null, null],
    },
    streakState: {
      streakDays: 1,
      lastStreakDateYMD: null,
    },
    monthlyBudget: 0,
    settings: { ...INITIAL_SETTINGS },
    categoryBudgets: {},
    wallets: [
      {
        id: 'dompet-utama',
        name: 'Dompet Tunai',
        shortName: 'Tunai',
        type: 'cash',
        balance: 0,
        accentColor: '#D2FC2B',
        cardGradient: 'linear-gradient(135deg, #27301C 0%, #14170F 100%)',
        textColor: 'light',
        cardNumberLast4: '',
        monthlyIn: 0,
        monthlyOut: 0,
        emoji: 'cash',
        cardDesign: 'default',
      },
    ],
    transactions: [],
    recurringItems: [],
    savingsGoals: [],
    debts: [],
    assets: [],
    shortcuts: INITIAL_CLEAN_SHORTCUTS.map((sc) => ({
      ...sc,
      preset: sc.preset ? { ...sc.preset } : undefined,
    })),
  };
}

