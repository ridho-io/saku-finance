import type {
  AssetItem,
  DebtRecord,
  MonthlySummary,
  RecurringItem,
  SavingsGoal,
  Transaction,
  Wallet,
  WidgetSize,
} from '../types/finance';
import { getLocalCurrentMonthKey, getLocalTodayDateKey } from './datePicker';
import { formatDueCountdownLabel } from './homeInsights';

export type WidgetId = 'nw' | 'sp' | 'sf' | 'nd' | 'wl' | 'cf';

export interface WidgetDefinition {
  id: WidgetId;
  size: WidgetSize;
  sizeLabel: string;
  titleId: string;
  titleEn: string;
  descriptionId: string;
  descriptionEn: string;
}

export const WIDGET_CATALOG: readonly WidgetDefinition[] = [
  {
    id: 'nw',
    size: 'small',
    sizeLabel: '1×1',
    titleId: 'Kekayaan Bersih',
    titleEn: 'Net worth',
    descriptionId: 'Total saldo dompet ditambah aset bersih dikurangi utang.',
    descriptionEn: 'Combined wallet balance plus net assets minus debts.',
  },
  {
    id: 'sp',
    size: 'small',
    sizeLabel: '1×1',
    titleId: 'Pengeluaran Bulan Ini',
    titleEn: 'Spent this month',
    descriptionId: 'Akumulasi belanja bulan berjalan atau awal bulan bersih.',
    descriptionEn: 'Current month expenses or a clean fresh-month indicator.',
  },
  {
    id: 'sf',
    size: 'small',
    sizeLabel: '1×1',
    titleId: 'Aman Dibelanjakan',
    titleEn: 'Safe to spend',
    descriptionId: 'Batas aman harian berdasar sisa anggaran & sisa hari.',
    descriptionEn: 'Daily safe budget based on remaining monthly allowance.',
  },
  {
    id: 'nd',
    size: 'small',
    sizeLabel: '1×1',
    titleId: 'Tagihan Terdekat',
    titleEn: 'Next due',
    descriptionId: 'Hitung mundur langganan atau cicilan yang paling dekat.',
    descriptionEn: 'Countdown to your nearest upcoming subscription or bill.',
  },
  {
    id: 'wl',
    size: 'medium',
    sizeLabel: '2×1',
    titleId: 'Dompet & Sisa Limit',
    titleEn: 'Wallet & Remaining limit',
    descriptionId: 'Saldo dompet utama beserta progres pemakaian anggaran.',
    descriptionEn: 'Primary wallet balance paired with monthly budget progress.',
  },
  {
    id: 'cf',
    size: 'large',
    sizeLabel: '2×2',
    titleId: 'Arus Kas & Target',
    titleEn: 'Cashflow & Goal',
    descriptionId: 'Ringkasan masuk/keluar bulan ini dan progres target tabungan.',
    descriptionEn: 'Monthly income vs expense snapshot and active savings goal.',
  },
];

const VALID_WIDGET_IDS = new Set<WidgetId>(WIDGET_CATALOG.map((w) => w.id));
export const DEFAULT_PINNED_WIDGETS = 'nw,sp,sf,nd';

export function parsePinnedWidgetIds(raw?: string | null): WidgetId[] {
  if (typeof raw !== 'string') return ['nw', 'sp', 'sf', 'nd'];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const out: WidgetId[] = [];
  for (const part of trimmed.split(',')) {
    const clean = part.trim() as WidgetId;
    if (VALID_WIDGET_IDS.has(clean) && !out.includes(clean)) {
      out.push(clean);
    }
  }
  return out;
}

export function serializePinnedWidgetIds(ids: readonly WidgetId[]): string {
  const unique: WidgetId[] = [];
  for (const id of ids) {
    if (VALID_WIDGET_IDS.has(id) && !unique.includes(id)) {
      unique.push(id);
    }
  }
  return unique.join(',').slice(0, 48);
}

export function togglePinnedWidgetId(raw: string | undefined, id: WidgetId): string {
  const current = parsePinnedWidgetIds(raw);
  const exists = current.includes(id);
  const next = exists ? current.filter((item) => item !== id) : [...current, id];
  return serializePinnedWidgetIds(next);
}

export interface LiveWidgetSnapshot {
  netWorth: number;
  walletTotal: number;
  assetTotal: number;
  debtTotal: number;
  monthlyExpense: number;
  monthlyIncome: number;
  monthlyBudget: number;
  remainingBudget: number;
  budgetUsedPct: number;
  dailySafeSpend: number;
  hasMonthSpending: boolean;
  hasBudgetConfigured: boolean;
  primaryWallet: Wallet | null;
  walletCount: number;
  nextDue: {
    id: string;
    title: string;
    amount: number;
    emoji: string;
    nextDueDateISO: string;
    daysLeft: number;
    countdownLabel: string;
  } | null;
  featuredGoal: SavingsGoal | null;
  featuredGoalPct: number;
  monthTxCount: number;
}

export function buildLiveWidgetData(params: {
  summary: MonthlySummary;
  wallets: Wallet[];
  transactions: Transaction[];
  recurringItems: RecurringItem[];
  savingsGoals: SavingsGoal[];
  assets?: AssetItem[];
  debts?: DebtRecord[];
  language?: 'Indonesia' | 'English';
  todayKey?: string;
}): LiveWidgetSnapshot {
  const {
    summary,
    wallets,
    transactions,
    recurringItems,
    savingsGoals,
    assets = [],
    debts = [],
    language = 'Indonesia',
    todayKey = getLocalTodayDateKey(),
  } = params;

  const monthKey = getLocalCurrentMonthKey();
  const monthTxs = transactions.filter((tx) => tx.dateISO.startsWith(monthKey));
  const walletTotal = wallets.reduce(
    (s, w) => (w.type === 'credit' ? s : s + w.balance),
    0
  );
  const creditDebtTotal = wallets.reduce(
    (s, w) => (w.type === 'credit' ? s + Math.max(0, w.balance) : s),
    0
  );
  const assetTotal = assets.reduce((s, a) => s + a.currentValue, 0);
  const debtTotal =
    debts
      .filter((d) => !d.isSettled && d.kind === 'hutang')
      .reduce((s, d) => s + d.amount, 0) + creditDebtTotal;
  const computedNetWorth = walletTotal + assetTotal - debtTotal;

  const remainingBudget = Math.max(0, summary.monthlyBudget - summary.monthlyExpense);
  const budgetUsedPct =
    summary.monthlyBudget > 0
      ? Math.min(100, Math.round((summary.monthlyExpense / summary.monthlyBudget) * 100))
      : 0;

  const activeExpenses = recurringItems
    .filter((r) => r.isActive && r.type === 'expense')
    .sort((a, b) => a.nextDueDateISO.localeCompare(b.nextDueDateISO));
  const upcoming = activeExpenses[0] ?? null;

  let nextDue: LiveWidgetSnapshot['nextDue'] = null;
  if (upcoming) {
    const dueMs = new Date(`${upcoming.nextDueDateISO}T00:00:00`).getTime();
    const todayMs = new Date(`${todayKey}T00:00:00`).getTime();
    const daysLeft = Math.round((dueMs - todayMs) / 86400000);
    nextDue = {
      id: upcoming.id,
      title: upcoming.title,
      amount: upcoming.amount,
      emoji: upcoming.emoji,
      nextDueDateISO: upcoming.nextDueDateISO,
      daysLeft,
      countdownLabel: formatDueCountdownLabel(daysLeft, language),
    };
  }

  const featuredGoal = savingsGoals[0] ?? null;
  const featuredGoalPct =
    featuredGoal && featuredGoal.targetAmount > 0
      ? Math.min(100, Math.round((featuredGoal.currentAmount / featuredGoal.targetAmount) * 100))
      : 0;

  return {
    netWorth:
      assets.length > 0 || debts.length > 0 || creditDebtTotal > 0
        ? computedNetWorth
        : summary.netWorth,
    walletTotal,
    assetTotal,
    debtTotal,
    monthlyExpense: summary.monthlyExpense,
    monthlyIncome: summary.monthlyIncome,
    monthlyBudget: summary.monthlyBudget,
    remainingBudget,
    budgetUsedPct,
    dailySafeSpend: summary.dailySafeSpend,
    hasMonthSpending: summary.monthlyExpense > 0,
    hasBudgetConfigured: summary.monthlyBudget > 0,
    primaryWallet: wallets.find((w) => w.type !== 'credit') ?? wallets[0] ?? null,
    walletCount: wallets.length,
    nextDue,
    featuredGoal,
    featuredGoalPct,
    monthTxCount: monthTxs.length,
  };
}
