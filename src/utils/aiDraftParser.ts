import { CATEGORIES } from '../data/mockFinance';
import type {
  Category,
  DebtRecord,
  MoreSection,
  NavTab,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/finance';
import type { SmartBudgetForecastResult } from './budgetForecast';
import { getLocalNowDateTimeISO } from './datePicker';

export interface ParsedTransactionDraft {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  categoryId: string;
  categoryLabel: string;
  categoryEmoji: string;
  walletId: string;
  walletName: string;
  toWalletId?: string;
  toWalletName?: string;
  dateISO: string;
  note?: string;
  itemsSummary?: string;
  summaryText: string;
}

export interface AppNavigationAction {
  label: string;
  tab: NavTab;
  moreSection?: MoreSection;
  openEmoney?: boolean;
}

export interface RawAiTransactionInput {
  type?: string;
  amount?: number;
  title?: string;
  categoryId?: string;
  walletId?: string;
  toWalletId?: string;
  dateISO?: string;
  note?: string;
  itemsSummary?: string;
  summaryText?: string;
}

/**
 * Normalizes any Gemini-extracted transaction draft against live wallets & categories
 * so amounts, IDs, and ISO dates are guaranteed safe before showing to the user.
 */
export function normalizeParsedTransactionDraft(
  raw: RawAiTransactionInput,
  wallets: Wallet[],
  categories: Category[] = CATEGORIES,
  fallbackDateISO = getLocalNowDateTimeISO(),
  id = `draft-${Date.now()}`
): ParsedTransactionDraft | null {
  const cleanAmount = Math.round(Number(raw.amount ?? 0));
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return null;

  const rawType = String(raw.type ?? 'expense').toLowerCase();
  const type: TransactionType =
    rawType === 'income' || rawType === 'transfer' ? rawType : 'expense';

  const sourceWallet =
    wallets.find(
      (w) =>
        w.id === raw.walletId ||
        w.shortName.toLowerCase() === String(raw.walletId ?? '').toLowerCase()
    ) ?? wallets[0];

  if (!sourceWallet) return null;

  let toWallet: Wallet | undefined;
  if (type === 'transfer') {
    toWallet =
      wallets.find(
        (w) =>
          w.id !== sourceWallet.id &&
          (w.id === raw.toWalletId ||
            w.shortName.toLowerCase() === String(raw.toWalletId ?? '').toLowerCase())
      ) ?? wallets.find((w) => w.id !== sourceWallet.id);
  }

  const matchedCategory =
    type === 'transfer'
      ? undefined
      : categories.find(
          (c) =>
            c.type === (type === 'income' ? 'income' : 'expense') &&
            (c.id === raw.categoryId ||
              c.label.toLowerCase() === String(raw.categoryId ?? '').toLowerCase())
        ) ?? categories.find((c) => c.type === (type === 'income' ? 'income' : 'expense'));

  const categoryId = type === 'transfer' ? 'transfer' : matchedCategory?.id ?? 'food';
  const categoryLabel = type === 'transfer' ? 'Transfer' : matchedCategory?.label ?? 'Makanan';
  const categoryEmoji = type === 'transfer' ? 'transfer' : matchedCategory?.emoji ?? 'food';

  const cleanedDate =
    typeof raw.dateISO === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw.dateISO.trim())
      ? raw.dateISO.trim().length === 16
        ? `${raw.dateISO.trim()}:00`
        : raw.dateISO.trim().slice(0, 19)
      : fallbackDateISO;

  const title =
    String(raw.title ?? '').trim() ||
    (type === 'transfer' && toWallet ? `Transfer ke ${toWallet.shortName}` : categoryLabel);

  return {
    id,
    type,
    amount: cleanAmount,
    title,
    categoryId,
    categoryLabel,
    categoryEmoji,
    walletId: sourceWallet.id,
    walletName: sourceWallet.shortName,
    toWalletId: toWallet?.id,
    toWalletName: toWallet?.shortName,
    dateISO: cleanedDate,
    note: raw.note?.trim() || undefined,
    itemsSummary: raw.itemsSummary?.trim() || undefined,
    summaryText: raw.summaryText?.trim() || `${title} • ${sourceWallet.shortName}`,
  };
}

/**
 * Normalizes navigation actions requested by Savvy AI tool calls.
 */
export function normalizeNavigationAction(target: string): AppNavigationAction | null {
  switch (target) {
    case 'home':
      return { label: 'Buka Beranda', tab: 'home' };
    case 'wallets':
      return { label: 'Buka Dompet', tab: 'wallets' };
    case 'analytics':
      return { label: 'Buka Laporan & Ramalan', tab: 'analytics' };
    case 'budgeting':
      return { label: 'Buka Budgeting', tab: 'more', moreSection: 'budgeting' };
    case 'subscriptions':
      return { label: 'Buka Rutin & Langganan', tab: 'more', moreSection: 'subscriptions' };
    case 'targets':
      return { label: 'Buka Target Tabungan', tab: 'more', moreSection: 'targets' };
    case 'debts':
      return { label: 'Buka Hutang & Piutang', tab: 'more', moreSection: 'debts' };
    case 'assets':
      return { label: 'Buka Aset & Kekayaan', tab: 'more', moreSection: 'assets' };
    case 'calendar':
      return { label: 'Buka Kalender Keuangan', tab: 'more', moreSection: 'calendar' };
    case 'profile':
      return { label: 'Buka Profil', tab: 'more', moreSection: 'profile' };
    case 'settings':
      return { label: 'Buka Pengaturan', tab: 'more', moreSection: 'settings' };
    case 'emoney':
      return { label: 'Cek Saldo e-Money NFC', tab: 'home', openEmoney: true };
    default:
      return null;
  }
}

export interface SakuAiContextPayload {
  userName: string;
  streakDays: number;
  todayISO: string;
  totalBalance: number;
  totalCreditDebt: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyBudget: number;
  dailySafeSpend: number;
  wallets: Array<{
    id: string;
    shortName: string;
    name: string;
    balance: number;
    type: string;
    creditLimit?: number;
    availableLimit?: number;
    utilizationPct?: number;
    statementDay?: number;
    dueDay?: number;
  }>;
  categories: Array<{ id: string; label: string; type: string }>;
  recentTransactions: Array<{
    title: string;
    amount: number;
    type: string;
    categoryLabel: string;
    walletName: string;
    dateISO: string;
  }>;
  recurringItems: Array<{
    title: string;
    amount: number;
    type: string;
    cycle: string;
    nextDueDateISO: string;
    isActive: boolean;
  }>;
  savingsGoals: Array<{
    title: string;
    currentAmount: number;
    targetAmount: number;
    deadlineLabel: string;
  }>;
  debts: Array<{
    person: string;
    kind: string;
    amount: number;
    dueDateLabel: string;
    isSettled: boolean;
  }>;
  forecast: {
    status: string;
    projectedTotalExpense: number;
    predictedRemainingBalance: number;
    predictedRemainingBudget: number;
    recommendedDailyCap: number;
  };
}

export function buildSavvyContextPayload(params: {
  userName: string;
  streakDays: number;
  todayISO: string;
  wallets: Wallet[];
  transactions: Transaction[];
  recurringItems: RecurringItem[];
  savingsGoals: SavingsGoal[];
  debts: DebtRecord[];
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyBudget: number;
  dailySafeSpend: number;
  forecast: SmartBudgetForecastResult;
}): SakuAiContextPayload {
  return {
    userName: params.userName,
    streakDays: params.streakDays,
    todayISO: params.todayISO,
    totalBalance: params.wallets.reduce(
      (sum, w) => (w.type === 'credit' ? sum : sum + w.balance),
      0
    ),
    totalCreditDebt: params.wallets.reduce(
      (sum, w) => (w.type === 'credit' ? sum + Math.max(0, w.balance) : sum),
      0
    ),
    monthlyIncome: params.monthlyIncome,
    monthlyExpense: params.monthlyExpense,
    monthlyBudget: params.monthlyBudget,
    dailySafeSpend: params.dailySafeSpend,
    wallets: params.wallets.map((w) => {
      if (w.type !== 'credit') {
        return {
          id: w.id,
          shortName: w.shortName,
          name: w.name,
          balance: w.balance,
          type: w.type,
        };
      }
      const limit = Math.max(0, Math.round(w.creditLimit ?? 0));
      const used = Math.max(0, Math.round(w.balance));
      return {
        id: w.id,
        shortName: w.shortName,
        name: w.name,
        balance: w.balance,
        type: w.type,
        creditLimit: limit,
        availableLimit: Math.max(0, limit - used),
        utilizationPct: limit > 0 ? Math.round((used / limit) * 100) : 0,
        statementDay: w.statementDay ?? 20,
        dueDay: w.dueDay ?? 5,
      };
    }),
    categories: CATEGORIES.map((c) => ({ id: c.id, label: c.label, type: c.type })),
    recentTransactions: params.transactions.slice(0, 14).map((t) => ({
      title: t.title,
      amount: t.amount,
      type: t.type,
      categoryLabel: t.categoryLabel,
      walletName: t.walletName,
      dateISO: t.dateISO,
    })),
    recurringItems: params.recurringItems.map((r) => ({
      title: r.title,
      amount: r.amount,
      type: r.type,
      cycle: r.cycle,
      nextDueDateISO: r.nextDueDateISO,
      isActive: r.isActive,
    })),
    savingsGoals: params.savingsGoals.map((g) => ({
      title: g.title,
      currentAmount: g.currentAmount,
      targetAmount: g.targetAmount,
      deadlineLabel: g.deadlineLabel,
    })),
    debts: params.debts.map((d) => ({
      person: d.person,
      kind: d.kind,
      amount: d.amount,
      dueDateLabel: d.dueDateLabel,
      isSettled: d.isSettled,
    })),
    forecast: {
      status: params.forecast.status,
      projectedTotalExpense: params.forecast.projectedTotalExpense,
      predictedRemainingBalance: params.forecast.predictedRemainingBalance,
      predictedRemainingBudget: params.forecast.predictedRemainingBudget,
      recommendedDailyCap: params.forecast.recommendedDailyCap,
    },
  };
}

const SLANG_AMOUNTS: Record<string, number> = {
  cepek: 100,
  gocap: 50,
  goceng: 5000,
  noceng: 2000,
  ceban: 10000,
  goban: 50000,
  pekgo: 150,
};

function parseIndonesianAmount(text: string): { amount: number; matchedToken: string } | null {
  const lower = text.toLowerCase();

  // Match number + Indonesian unit (e.g. 25rb, 25 ribu, 1.5jt, 1,5 juta, 50k)
  const unitMatch = lower.match(
    /(?:rp\.?\s*)?(\d+(?:[.,]\d{1,3})?)\s*(rb|ribu|jt|juta|k)\b/i
  );
  if (unitMatch) {
    const rawNum = unitMatch[1].replace(',', '.');
    const numeric = Number.parseFloat(rawNum);
    const unit = unitMatch[2].toLowerCase();
    const mult = unit === 'jt' || unit === 'juta' ? 1_000_000 : 1_000;
    const amount = Math.round(numeric * mult);
    if (Number.isFinite(amount) && amount > 0) {
      return { amount, matchedToken: unitMatch[0] };
    }
  }

  // Match slang words
  for (const [word, val] of Object.entries(SLANG_AMOUNTS)) {
    const re = new RegExp(`\\b${word}\\b`, 'i');
    const m = lower.match(re);
    if (m) {
      return { amount: val, matchedToken: m[0] };
    }
  }

  // Match plain grouped or integer Rupiah numbers >= 100 (e.g. 25.000, 38000, Rp 50000)
  const plainMatch = lower.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{3,9})\b/i);
  if (plainMatch) {
    const digits = plainMatch[1].replace(/[.,]/g, '');
    const amount = Number.parseInt(digits, 10);
    if (Number.isFinite(amount) && amount > 0) {
      return { amount, matchedToken: plainMatch[0] };
    }
  }

  return null;
}

function shiftISODays(baseISO: string, dayOffset: number): string {
  const clean = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(baseISO)
    ? baseISO
    : getLocalNowDateTimeISO();
  const [datePart, timePart = '12:00:00'] = clean.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + dayOffset);
  const pad = (n: number) => String(n).padStart(2, '0');
  const normalizedTime = timePart.length === 5 ? `${timePart}:00` : timePart.slice(0, 8);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${normalizedTime}`;
}

function detectCategoryId(
  textLower: string,
  txType: TransactionType,
  categories: Category[]
): string {
  if (txType === 'transfer') return 'transfer';

  const rules: Array<{ type: 'expense' | 'income'; catId: string; pattern: RegExp }> = [
    {
      type: 'income',
      catId: 'salary',
      pattern: /\b(gaji|payroll|salary|thr|tunjangan)\b/i,
    },
    {
      type: 'income',
      catId: 'freelance',
      pattern: /\b(freelance|proyek|project|fee|honor|komisi|bonus)\b/i,
    },
    {
      type: 'income',
      catId: 'cashback',
      pattern: /\b(cashback|bunga|dividen|refund)\b/i,
    },
    {
      type: 'expense',
      catId: 'coffee',
      pattern: /\b(kopi|ngopi|coffee|kenangan|starbucks|janji jiwa|fore|matcha|latte|boba|camilan|snack)\b/i,
    },
    {
      type: 'expense',
      catId: 'food',
      pattern: /\b(makan|warteg|sarapan|siang|malam|mie|bakso|ayam|sate|nasi|resto|food|gofood|grabfood|shopeefood)\b/i,
    },
    {
      type: 'expense',
      catId: 'transport',
      pattern: /\b(bensin|pertalite|pertamax|solar|parkir|tol|ojol|gojek|grab|maxim|mrt|krl|transjakarta|kereta|tiket|bus|taxi|transport|grabcar|gocar)\b/i,
    },
    {
      type: 'expense',
      catId: 'bills',
      pattern: /\b(listrik|token|pln|wifi|internet|indihome|biznet|pdam|air|pulsa|paket data|kuota|tagihan|cicilan|sewa|kos|kontrakan|bpjs|pajak)\b/i,
    },
    {
      type: 'expense',
      catId: 'shopping',
      pattern: /\b(belanja|indomaret|alfamart|superindo|hypermart|shopee|tokopedia|lazada|blibli|baju|sepatu|sabun|skincare)\b/i,
    },
    {
      type: 'expense',
      catId: 'entertainment',
      pattern: /\b(nonton|bioskop|xxi|cgv|netflix|spotify|youtube|game|steam|hiburan|konser)\b/i,
    },
  ];

  for (const rule of rules) {
    if (rule.type === txType && rule.pattern.test(textLower)) {
      if (categories.some((c) => c.id === rule.catId)) {
        return rule.catId;
      }
    }
  }

  return (
    categories.find((c) => c.type === txType)?.id ??
    (txType === 'income' ? 'salary' : 'food')
  );
}

/**
 * Offline deterministic natural-language parser fallback so quick text entry
 * (e.g. "kopi 25rb gopay") still works cleanly without network or Gemini API.
 */
export function parseLocalTransactionFallback(params: {
  text: string;
  wallets: Wallet[];
  categories?: Category[];
  todayISO?: string;
}): ParsedTransactionDraft | null {
  const rawText = params.text.trim();
  if (!rawText || params.wallets.length === 0) return null;

  const cats = params.categories ?? CATEGORIES;
  const parsedAmt = parseIndonesianAmount(rawText);
  if (!parsedAmt) return null;

  const lower = rawText.toLowerCase();
  const matchedWallets = params.wallets
    .map((w) => {
      const idxId = lower.search(new RegExp(`\\b${w.id.toLowerCase()}\\b`));
      const idxShort = lower.search(
        new RegExp(`\\b${w.shortName.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
      );
      const pos = idxId >= 0 ? idxId : idxShort;
      return { wallet: w, pos };
    })
    .filter((m) => m.pos >= 0)
    .sort((a, b) => a.pos - b.pos);

  const isTransferHint =
    /\b(transfer|tf|kirim saldo|pindah saldo|top\s*up)\b/i.test(lower) &&
    matchedWallets.length >= 2;
  const isIncomeHint =
    !isTransferHint &&
    /\b(gaji|pemasukan|uang masuk|masuk|bonus|freelance|cashback|thr|terima|pendapatan)\b/i.test(
      lower
    );

  const txType: TransactionType = isTransferHint
    ? 'transfer'
    : isIncomeHint
      ? 'income'
      : 'expense';

  const sourceWallet = matchedWallets[0]?.wallet ?? params.wallets[0];
  const destWallet =
    txType === 'transfer'
      ? matchedWallets[1]?.wallet ?? params.wallets.find((w) => w.id !== sourceWallet.id)
      : undefined;

  const baseDate = params.todayISO ?? getLocalNowDateTimeISO();
  const dateISO = /\bkemarin\b/i.test(lower) ? shiftISODays(baseDate, -1) : baseDate;

  const categoryId = detectCategoryId(lower, txType, cats);

  // Build readable title by removing amount token, wallet names, and date/preposition noise
  let titleClean = rawText.replace(parsedAmt.matchedToken, ' ');
  for (const w of params.wallets) {
    const escapedShort = w.shortName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    titleClean = titleClean
      .replace(new RegExp(`\\b${w.id}\\b`, 'gi'), ' ')
      .replace(new RegExp(`\\b${escapedShort}\\b`, 'gi'), ' ');
  }
  titleClean = titleClean
    .replace(/\b(hari ini|kemarin|pakai|pake|via|dari|ke|di|sebesar|senilai)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const formattedTitle =
    titleClean.length > 0
      ? titleClean.charAt(0).toUpperCase() + titleClean.slice(1)
      : '';

  return normalizeParsedTransactionDraft(
    {
      type: txType,
      amount: parsedAmt.amount,
      title: formattedTitle || undefined,
      categoryId,
      walletId: sourceWallet.id,
      toWalletId: destWallet?.id,
      dateISO,
      summaryText: formattedTitle
        ? `${formattedTitle} • ${sourceWallet.shortName}`
        : undefined,
    },
    params.wallets,
    cats,
    baseDate,
    `local-draft-${Date.now()}`
  );
}

