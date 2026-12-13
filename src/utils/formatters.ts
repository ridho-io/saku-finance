import type { AppSettings, MonthlySummary, Transaction, Wallet } from '../types/finance';
import { getLocalTodayDateKey, getRemainingDaysInMonth } from './datePicker';
import { convertIdrToCurrency, getCurrencyConfig } from './preferences';

let activeCurrencyPreference: AppSettings['currency'] = 'IDR';
let activeLanguagePreference: AppSettings['language'] = 'Indonesia';

export function setActiveDisplayPreferences(prefs: {
  currency?: AppSettings['currency'];
  language?: AppSettings['language'];
}) {
  if (prefs.currency) activeCurrencyPreference = prefs.currency;
  if (prefs.language) activeLanguagePreference = prefs.language;
}

export function getActiveCurrencyPreference(): AppSettings['currency'] {
  return activeCurrencyPreference;
}

export function getActiveLanguagePreference(): AppSettings['language'] {
  return activeLanguagePreference;
}

function groupDigits(wholeStr: string, sep: '.' | ','): string {
  return wholeStr.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/**
 * Formats an IDR base amount using the active currency preference (IDR, USD, SGD)
 * or explicit currency override. Defaults to Indonesian Rupiah ("Rp 3.960.000").
 */
export function formatIDR(
  amount: number,
  options?: { showSign?: boolean; hideDecimals?: boolean; currency?: AppSettings['currency'] }
): string {
  const currency = options?.currency ?? activeCurrencyPreference;
  const cfg = getCurrencyConfig(currency);
  const converted = convertIdrToCurrency(amount, currency);

  const prefixSign = options?.showSign
    ? converted > 0
      ? '+'
      : converted < 0
        ? '-'
        : ''
    : converted < 0
      ? '-'
      : '';
  const symbolPrefix = cfg.spaceAfterSymbol ? `${cfg.symbol} ` : cfg.symbol;

  if (currency === 'IDR') {
    const abs = Math.abs(Math.round(converted));
    const formatted = groupDigits(abs.toString(), cfg.thousandsSep);
    return `${prefixSign}${symbolPrefix}${formatted}`;
  }

  const abs = Math.abs(converted);
  const fixed = abs.toFixed(2);
  const [wholePart, decPart] = fixed.split('.');
  const grouped = groupDigits(wholePart, cfg.thousandsSep);
  return `${prefixSign}${symbolPrefix}${grouped}${cfg.decimalSep}${decPart}`;
}

/**
 * Splits a formatted balance into primary and muted trailing ".000" parts
 * to match the dual-weight hero typography seen in the Saku reference UI.
 */
export function splitHeroBalance(
  amount: number,
  currency: AppSettings['currency'] = activeCurrencyPreference
): { main: string; trailing: string } {
  if (currency === 'IDR') {
    const abs = Math.abs(Math.round(amount));
    const formatted = groupDigits(abs.toString(), '.');
    const sign = amount < 0 ? '-' : '';

    if (formatted.endsWith('.000') && formatted.length > 4) {
      return {
        main: `${sign}Rp ${formatted.slice(0, -4)}`,
        trailing: '.000',
      };
    }

    return {
      main: `${sign}Rp ${formatted}`,
      trailing: '',
    };
  }

  const full = formatIDR(amount, { currency });
  return {
    main: full,
    trailing: '',
  };
}

/**
 * Splits a currency amount into main whole part, muted ".000" suffix (IDR when divisible by 1000),
 * and non-zero decimal cents (omitting ",00" for IDR).
 */
export function splitBalanceDecimals(
  amount: number,
  currency: AppSettings['currency'] = activeCurrencyPreference
): {
  main: string;
  mutedThousands: string;
  decimals: string;
} {
  const safe = Number.isFinite(amount) ? amount : 0;
  const cfg = getCurrencyConfig(currency);
  const converted = convertIdrToCurrency(safe, currency);
  const sign = converted < 0 ? '-' : '';
  const abs = Math.abs(converted);
  const symbolPrefix = cfg.spaceAfterSymbol ? `${cfg.symbol} ` : cfg.symbol;

  const totalCents = Math.round(abs * 100);
  const whole = Math.floor(totalCents / 100);
  const centsNum = totalCents % 100;
  const decimals =
    currency === 'IDR' && centsNum === 0
      ? ''
      : `${cfg.decimalSep}${String(centsNum).padStart(2, '0')}`;
  const formattedWhole = groupDigits(whole.toString(), cfg.thousandsSep);

  if (currency === 'IDR' && formattedWhole.endsWith('.000') && formattedWhole.length > 4) {
    return {
      main: `${sign}${symbolPrefix}${formattedWhole.slice(0, -4)}`,
      mutedThousands: '.000',
      decimals,
    };
  }

  return {
    main: `${sign}${symbolPrefix}${formattedWhole}`,
    mutedThousands: '',
    decimals,
  };
}

export interface BalanceDisplayParts {
  prefix: string;
  leadDigits: string;
  restMain: string;
  mutedThousands: string;
  decimals: string;
}

/**
 * Splits a formatted balance into currency prefix, 1-2 leading digits (only when the leading
 * digit group is not 3-digit hundreds like 890.000 and not zero), remaining whole digits,
 * muted ".000", and decimals.
 */
export function splitBalanceDisplayParts(
  amount: number,
  currency: AppSettings['currency'] = activeCurrencyPreference
): BalanceDisplayParts {
  const { main, mutedThousands, decimals } = splitBalanceDecimals(amount, currency);
  const match = main.match(/^([^0-9]*)(\d+)(.*)$/);

  if (!match) {
    return {
      prefix: main,
      leadDigits: '',
      restMain: '',
      mutedThousands,
      decimals,
    };
  }

  const prefix = match[1] ?? '';
  const firstGroup = match[2] ?? '';
  const rest = match[3] ?? '';

  const hasMillionGroups =
    firstGroup.length === 2 &&
    mutedThousands !== '' &&
    rest.startsWith('.');

  if (!hasMillionGroups) {
    return {
      prefix,
      leadDigits: '',
      restMain: `${firstGroup}${rest}`,
      mutedThousands,
      decimals,
    };
  }

  return {
    prefix,
    leadDigits: firstGroup,
    restMain: rest,
    mutedThousands,
    decimals,
  };
}

/**
 * Extracts integer Rupiah digits from pasted clipboard text like "Rp 125.000,00" or "25000".
 */
export function extractClipboardAmountDigits(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) return '';
  const withoutCents = trimmed.replace(/[,.]\d{2}$/, '');
  const digits = withoutCents.replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.replace(/^0+/, '');
  return normalized.slice(0, 12);
}

/**
 * Formats an ISO timestamp into a clean human-readable date group header.
 */
export function getDateGroupLabel(
  dateISO: string,
  referenceDateISO: string = getLocalTodayDateKey(),
  language: AppSettings['language'] = activeLanguagePreference
): string {
  const datePart = dateISO.slice(0, 10);
  if (datePart === referenceDateISO) return language === 'English' ? 'Today' : 'Hari ini';

  const refDate = new Date(`${referenceDateISO}T00:00:00`);
  const txDate = new Date(`${datePart}T00:00:00`);
  const diffDays = Math.round((refDate.getTime() - txDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) return language === 'English' ? 'Yesterday' : 'Kemarin';

  const days =
    language === 'English'
      ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months =
    language === 'English'
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dayName = days[txDate.getDay()];
  const dayNum = txDate.getDate();
  const monthName = months[txDate.getMonth()];
  return `${dayName}, ${dayNum} ${monthName}`;
}

/**
 * Formats an ISO timestamp into "29 Nov 2026, 05:52".
 */
export function formatDateTimeLabel(
  dateISO: string,
  language: AppSettings['language'] = activeLanguagePreference
): string {
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return dateISO;
  const months =
    language === 'English'
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

/**
 * Groups transactions by date key (YYYY-MM-DD) sorted descending and calculates daily net.
 */
export function groupTransactionsByDate(
  transactions: Transaction[],
  referenceDateISO: string = getLocalTodayDateKey(),
  language: AppSettings['language'] = activeLanguagePreference
): Array<{ dateKey: string; label: string; dailyNet: number; items: Transaction[] }> {
  const sorted = [...transactions].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  const groups = new Map<string, Transaction[]>();

  for (const tx of sorted) {
    const key = tx.dateISO.slice(0, 10);
    const list = groups.get(key) ?? [];
    list.push(tx);
    groups.set(key, list);
  }

  return Array.from(groups.entries()).map(([dateKey, items]) => {
    const dailyNet = items.reduce((sum, tx) => {
      if (tx.type === 'expense') return sum - tx.amount;
      if (tx.type === 'income') return sum + tx.amount;
      return sum;
    }, 0);

    return {
      dateKey,
      label: getDateGroupLabel(dateKey, referenceDateISO, language),
      dailyNet,
      items,
    };
  });
}

/**
 * Computes live dashboard summary metrics from current wallets & transactions.
 */
export function computeMonthlySummary(
  wallets: Wallet[],
  transactions: Transaction[],
  monthlyBudget: number,
  remainingDaysInMonth: number = getRemainingDaysInMonth(),
  activeMonthKey?: string
): MonthlySummary {
  const totalBalance = wallets.reduce(
    (sum, w) => (w.type === 'credit' ? sum : sum + w.balance),
    0
  );
  const totalCreditDebt = wallets.reduce(
    (sum, w) => (w.type === 'credit' ? sum + Math.max(0, w.balance) : sum),
    0
  );

  let monthlyExpense = 0;
  let monthlyIncome = 0;

  for (const tx of transactions) {
    if (!tx.includeInReport) continue;
    if (activeMonthKey && !tx.dateISO.startsWith(activeMonthKey)) continue;
    if (tx.type === 'expense') monthlyExpense += tx.amount;
    if (tx.type === 'income') monthlyIncome += tx.amount;
  }

  const budgetRemaining = Math.max(0, monthlyBudget - monthlyExpense);
  const dailySafeSpend = Math.round(budgetRemaining / Math.max(1, remainingDaysInMonth));
  const previousMonthDelta = monthlyIncome - monthlyExpense;

  return {
    totalBalance,
    monthlyExpense,
    monthlyIncome,
    monthlyBudget,
    previousMonthDelta,
    dailySafeSpend,
    netWorth: totalBalance - totalCreditDebt,
    totalCreditDebt,
  };
}
