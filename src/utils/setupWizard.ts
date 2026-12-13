import { INITIAL_CLEAN_SHORTCUTS } from '../data/mockFinance';
import type {
  AppSettings,
  HomeShortcut,
  RecurringItem,
  Wallet,
  WalletCardDesignId,
  WalletType,
} from '../types/finance';
import { getDaysInMonth } from './datePicker';
import { createWalletRecord } from './walletDeck';

export type SetupCurrency = AppSettings['currency'];
export type SetupLoggingMode = 'manual' | 'smart_shortcuts';
export type SetupReminderLeadDays = 1 | 3 | 7;

export interface SetupWalletPreset {
  id: string;
  label: string;
  fullName: string;
  shortName: string;
  type: WalletType;
  cardDesign: WalletCardDesignId;
  emoji: string;
  themeId: string;
}

export const SETUP_WALLET_PRESETS: SetupWalletPreset[] = [
  {
    id: 'bca',
    label: 'BCA',
    fullName: 'BCA Debit',
    shortName: 'BCA',
    type: 'bank',
    cardDesign: 'bca',
    emoji: 'card',
    themeId: 'cobalt',
  },
  {
    id: 'mandiri',
    label: 'Mandiri',
    fullName: 'Bank Mandiri',
    shortName: 'Mandiri',
    type: 'bank',
    cardDesign: 'mandiri',
    emoji: 'bank',
    themeId: 'gold',
  },
  {
    id: 'seabank',
    label: 'SeaBank',
    fullName: 'SeaBank',
    shortName: 'SeaBank',
    type: 'bank',
    cardDesign: 'seabank',
    emoji: 'waves',
    themeId: 'sunset',
  },
  {
    id: 'jago',
    label: 'Bank Jago',
    fullName: 'Bank Jago',
    shortName: 'Jago',
    type: 'bank',
    cardDesign: 'jago',
    emoji: 'zap',
    themeId: 'gold',
  },
  {
    id: 'gopay',
    label: 'GoPay',
    fullName: 'GoPay',
    shortName: 'GoPay',
    type: 'ewallet',
    cardDesign: 'gopay',
    emoji: 'phone',
    themeId: 'cyan',
  },
  {
    id: 'dana',
    label: 'DANA',
    fullName: 'DANA',
    shortName: 'DANA',
    type: 'ewallet',
    cardDesign: 'dana',
    emoji: 'wallet',
    themeId: 'cobalt',
  },
  {
    id: 'cash',
    label: 'Tunai',
    fullName: 'Dompet Tunai',
    shortName: 'Tunai',
    type: 'cash',
    cardDesign: 'default',
    emoji: 'cash',
    themeId: 'obsidian',
  },
];

export interface SetupBillTemplate {
  id: string;
  label: string;
  labelEn: string;
  emoji: string;
  categoryId: string;
  defaultDueDay: number;
  defaultAmount: number;
  cardColor: string;
}

export const SETUP_BILL_TEMPLATES: SetupBillTemplate[] = [
  {
    id: 'electricity',
    label: 'Listrik',
    labelEn: 'Electricity',
    emoji: 'zap',
    categoryId: 'bills',
    defaultDueDay: 5,
    defaultAmount: 250000,
    cardColor: '#F59E0B',
  },
  {
    id: 'internet',
    label: 'Internet',
    labelEn: 'Internet',
    emoji: 'wifi',
    categoryId: 'bills',
    defaultDueDay: 12,
    defaultAmount: 350000,
    cardColor: '#3B82F6',
  },
  {
    id: 'phone',
    label: 'Telepon',
    labelEn: 'Phone',
    emoji: 'phone',
    categoryId: 'bills',
    defaultDueDay: 15,
    defaultAmount: 100000,
    cardColor: '#06B6D4',
  },
  {
    id: 'rent',
    label: 'Sewa / Kos',
    labelEn: 'Rent',
    emoji: 'home',
    categoryId: 'bills',
    defaultDueDay: 1,
    defaultAmount: 1500000,
    cardColor: '#8B5CF6',
  },
  {
    id: 'streaming',
    label: 'Streaming',
    labelEn: 'Streaming',
    emoji: 'tv',
    categoryId: 'entertainment',
    defaultDueDay: 18,
    defaultAmount: 65000,
    cardColor: '#EF4444',
  },
  {
    id: 'music',
    label: 'Musik',
    labelEn: 'Music',
    emoji: 'music',
    categoryId: 'entertainment',
    defaultDueDay: 20,
    defaultAmount: 55000,
    cardColor: '#16A34A',
  },
  {
    id: 'insurance',
    label: 'Asuransi',
    labelEn: 'Insurance',
    emoji: 'shield',
    categoryId: 'bills',
    defaultDueDay: 10,
    defaultAmount: 150000,
    cardColor: '#10B981',
  },
  {
    id: 'gym',
    label: 'Gym',
    labelEn: 'Gym',
    emoji: 'dumbbell',
    categoryId: 'shopping',
    defaultDueDay: 25,
    defaultAmount: 300000,
    cardColor: '#F97316',
  },
];

export interface SetupBillDraft {
  templateId: string;
  title: string;
  emoji: string;
  categoryId: string;
  dueDay: number;
  amount: number;
  cardColor: string;
}

export interface SetupWizardState {
  currency: SetupCurrency;
  walletPresetId: string;
  walletName: string;
  walletType: WalletType;
  walletBalance: number;
  bills: SetupBillDraft[];
  remindersEnabled: boolean;
  reminderLeadDays: SetupReminderLeadDays;
  loggingMode: SetupLoggingMode;
}

export interface SetupWizardCommitResult {
  wallet: Wallet;
  recurringItems: RecurringItem[];
  settingsPatch: Partial<AppSettings>;
  suggestedMonthlyBudget: number;
  shortcuts: HomeShortcut[];
}

export function computeMonthlyDayDueDateISO(
  dueDay: number,
  referenceDate: Date = new Date()
): string {
  const safeDay = Math.max(1, Math.min(28, Math.round(dueDay || 1)));
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const todayDay = referenceDate.getDate();

  let targetYear = year;
  let targetMonth = month;
  if (safeDay < todayDay) {
    const next = new Date(year, month + 1, 1);
    targetYear = next.getFullYear();
    targetMonth = next.getMonth();
  }

  const clampedDay = Math.min(safeDay, getDaysInMonth(targetYear, targetMonth));
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return `${targetYear}-${pad2(targetMonth + 1)}-${pad2(clampedDay)}`;
}

export function buildSetupWizardCommit(
  state: SetupWizardState,
  walletId = 'dompet-utama',
  referenceDate: Date = new Date()
): SetupWizardCommitResult {
  const preset =
    SETUP_WALLET_PRESETS.find((p) => p.id === state.walletPresetId) ?? SETUP_WALLET_PRESETS[0];
  const cleanName = state.walletName.trim() || preset.fullName;
  const cleanShort = cleanName.split(/\s+/)[0] || cleanName;
  const cleanBalance = Math.max(0, Math.round(Number(state.walletBalance) || 0));

  const wallet = createWalletRecord(
    {
      name: cleanName,
      shortName: cleanShort,
      type: state.walletType,
      balance: cleanBalance,
      themeId: preset.themeId,
      emoji: preset.emoji,
      cardDesign:
        state.walletType === 'cash' && preset.cardDesign !== 'default'
          ? 'default'
          : preset.cardDesign,
      cardNumberLast4: '',
    },
    walletId
  );

  const recurringItems: RecurringItem[] = state.bills
    .filter((b) => Math.round(b.amount) > 0 && b.title.trim().length > 0)
    .map((b, idx) => ({
      id: `rec-setup-${b.templateId}-${idx + 1}`,
      title: b.title.trim(),
      amount: Math.round(b.amount),
      type: 'expense',
      cycle: 'Bulanan',
      nextDueDateISO: computeMonthlyDayDueDateISO(b.dueDay, referenceDate),
      categoryId: b.categoryId || 'bills',
      walletId: wallet.id,
      emoji: b.emoji || 'repeat',
      isActive: true,
      autoLog: state.loggingMode === 'smart_shortcuts',
      cardColor: b.cardColor || '#1D4ED8',
      kindTag: 'rutin',
      historyDates: [],
    }));

  const totalRecurringExpense = recurringItems.reduce((sum, item) => sum + item.amount, 0);
  const suggestedMonthlyBudget =
    totalRecurringExpense > 0
      ? Math.max(totalRecurringExpense + 1000000, Math.round(totalRecurringExpense * 1.5))
      : 0;

  const shortcuts: HomeShortcut[] = INITIAL_CLEAN_SHORTCUTS.map((sc) => ({
    ...sc,
    preset: sc.preset ? { ...sc.preset, walletId: wallet.id } : undefined,
  }));

  return {
    wallet,
    recurringItems,
    settingsPatch: {
      currency: state.currency,
      remindersEnabled: state.remindersEnabled,
      reminderLeadDays: state.reminderLeadDays,
    },
    suggestedMonthlyBudget,
    shortcuts,
  };
}
