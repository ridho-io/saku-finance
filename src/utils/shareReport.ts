import type { MonthlySummary, Transaction } from '../types/finance';
import type { SmartBudgetForecastResult } from './budgetForecast';
import type { StreakProfile } from './financeModules';
import { formatIDR } from './formatters';

export interface ShareReportInput {
  userName: string;
  periodLabel: string;
  summary: MonthlySummary;
  forecast: SmartBudgetForecastResult;
  streakDays: number;
  streakProfile: StreakProfile;
  transactions: Transaction[];
  hideAmounts?: boolean;
}

export interface TopCategoryHighlight {
  emoji: string;
  label: string;
  spent: number;
  sharePercent: number;
}

export function getTopExpenseCategory(transactions: Transaction[]): TopCategoryHighlight | null {
  const map = new Map<string, TopCategoryHighlight>();
  let totalExpense = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense' || !tx.includeInReport) continue;
    totalExpense += tx.amount;
    const prev = map.get(tx.categoryId);
    if (prev) {
      prev.spent += tx.amount;
    } else {
      map.set(tx.categoryId, {
        emoji: tx.categoryEmoji,
        label: tx.categoryLabel,
        spent: tx.amount,
        sharePercent: 0,
      });
    }
  }

  const list = Array.from(map.values()).sort((a, b) => b.spent - a.spent);
  if (list.length === 0) return null;
  const top = list[0];
  return {
    ...top,
    sharePercent: totalExpense > 0 ? Math.round((top.spent / totalExpense) * 100) : 0,
  };
}

export function buildShareableReportText(input: ShareReportInput): string {
  const mask = (val: string) => (input.hideAmounts ? 'Rp ••••••' : val);
  const netFlow = input.summary.monthlyIncome - input.summary.monthlyExpense;
  const budgetPct =
    input.summary.monthlyBudget > 0
      ? Math.round((input.summary.monthlyExpense / input.summary.monthlyBudget) * 100)
      : 0;
  const topCat = getTopExpenseCategory(input.transactions);

  const lines = [
    `Rapor Keuangan Saku — ${input.periodLabel}`,
    `${input.userName} · ${input.streakDays} Hari Streak (${input.streakProfile.stageLabel})`,
    '',
    `• Pemasukan: ${mask(formatIDR(input.summary.monthlyIncome, { showSign: true }))}`,
    `• Pengeluaran: ${mask(formatIDR(-input.summary.monthlyExpense, { showSign: true }))}`,
    `• Arus Bersih: ${mask(formatIDR(netFlow, { showSign: true }))}`,
    `• Anggaran Terpakai: ${budgetPct}% (${input.streakProfile.healthLabel})`,
    `• Proyeksi Akhir Bulan: ${
      input.forecast.status === 'on_track'
        ? 'Aman sesuai anggaran'
        : input.forecast.status === 'caution'
          ? 'Waspada mendekati batas'
          : 'Berisiko melebihi batas'
    }`,
  ];

  if (topCat) {
    lines.push(
      `• Pos Terbesar: ${topCat.label} (${topCat.sharePercent}% · ${mask(formatIDR(topCat.spent))})`
    );
  }

  lines.push('', 'Dicatat rapi bareng Saku');
  return lines.join('\n');
}
