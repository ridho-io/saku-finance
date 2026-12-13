import type { Category, DebtRecord, Transaction } from '../types/finance';
import { getLocalNowDateTimeISO } from './datePicker';

export interface CategoryBudgetProgress {
  categoryId: string;
  label: string;
  emoji: string;
  spent: number;
  limit: number;
  percent: number;
  status: 'safe' | 'warning' | 'over';
}

export interface DebtSummary {
  totalHutang: number;
  totalPiutang: number;
  netBalance: number;
  activeCount: number;
}

export interface StreakStage {
  level: number;
  name: string;
  minDays: number;
}

export interface BadgeItem {
  id: string;
  code: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface StreakProfile {
  level: number;
  stageLabel: string;
  stageName: string;
  healthLabel: string;
  shieldLabel: string;
  mascotSpeech: string;
  nextStageLabel: string | null;
  daysToNextStage: number;
  progressPercent: number;
  badges: BadgeItem[];
}

export const STREAK_STAGES: StreakStage[] = [
  { level: 1, name: 'Telur Baru', minDays: 1 },
  { level: 2, name: 'Mulai Retak', minDays: 3 },
  { level: 3, name: 'Naga Muda', minDays: 7 },
  { level: 4, name: 'Penjaga Emas', minDays: 30 },
];

export function normalizeDateTimeISO(
  rawInput?: string,
  fallbackISO: string = getLocalNowDateTimeISO()
): string {
  if (!rawInput || !rawInput.trim()) return fallbackISO;
  const trimmed = rawInput.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return fallbackISO;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  const ss = String(parsed.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}`;
}

export function toDateTimeLocalValue(dateISO: string): string {
  const clean = normalizeDateTimeISO(dateISO);
  return clean.slice(0, 16);
}

export function computeCategoryBudgets(
  categories: Category[],
  budgetOverrides: Record<string, number>,
  transactions: Transaction[],
  activeMonthKey?: string
): CategoryBudgetProgress[] {
  const spentMap = new Map<string, number>();
  for (const tx of transactions) {
    if (!tx.includeInReport || tx.type !== 'expense') continue;
    if (activeMonthKey && !tx.dateISO.startsWith(activeMonthKey)) continue;
    spentMap.set(tx.categoryId, (spentMap.get(tx.categoryId) ?? 0) + tx.amount);
  }

  return categories
    .filter((c) => c.type === 'expense')
    .map((cat) => {
      const limit = Math.max(0, Math.round(budgetOverrides[cat.id] ?? cat.budgetLimit ?? 500000));
      const spent = spentMap.get(cat.id) ?? 0;
      const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const status: CategoryBudgetProgress['status'] =
        percent >= 100 ? 'over' : percent >= 80 ? 'warning' : 'safe';

      return {
        categoryId: cat.id,
        label: cat.label,
        emoji: cat.emoji,
        spent,
        limit,
        percent,
        status,
      };
    });
}

export function computeDebtSummary(debts: DebtRecord[]): DebtSummary {
  let totalHutang = 0;
  let totalPiutang = 0;
  let activeCount = 0;

  for (const item of debts) {
    if (item.isSettled) continue;
    activeCount += 1;
    if (item.kind === 'hutang') {
      totalHutang += item.amount;
    } else {
      totalPiutang += item.amount;
    }
  }

  return {
    totalHutang,
    totalPiutang,
    netBalance: totalPiutang - totalHutang,
    activeCount,
  };
}

export function computeStreakProfile(
  streakDays: number,
  monthlyExpense: number,
  monthlyBudget: number,
  txCount: number,
  goalCount: number,
  walletCount: number
): StreakProfile {
  const cleanDays = Math.max(1, Math.round(streakDays));
  let stageIdx = 0;
  for (let i = STREAK_STAGES.length - 1; i >= 0; i -= 1) {
    if (cleanDays >= STREAK_STAGES[i].minDays) {
      stageIdx = i;
      break;
    }
  }

  const currentStage = STREAK_STAGES[stageIdx];
  const nextStage = STREAK_STAGES[stageIdx + 1] ?? null;

  const daysToNextStage = nextStage ? Math.max(0, nextStage.minDays - cleanDays) : 0;
  const stageSpan = nextStage ? Math.max(1, nextStage.minDays - currentStage.minDays) : 1;
  const progressPercent = nextStage
    ? Math.min(100, Math.max(8, Math.round(((cleanDays - currentStage.minDays) / stageSpan) * 100)))
    : 100;

  const budgetRatio = monthlyBudget > 0 ? monthlyExpense / monthlyBudget : 0;

  let healthLabel = 'Terjaga';
  let mascotSpeech = 'Mantap! Ritme pengeluaranmu bulan ini tetap sehat dan terkendali.';

  if (txCount < 3) {
    healthLabel = 'Belum cukup data';
    mascotSpeech = 'Catatanmu bulan ini masih sedikit, terus catat supaya kesehatanku makin jelas.';
  } else if (budgetRatio >= 1) {
    healthLabel = 'Perlu Rem';
    mascotSpeech = 'Anggaran bulan ini sudah terlewati. Yuk tahan jajan dulu beberapa hari ke depan!';
  } else if (budgetRatio >= 0.8) {
    healthLabel = 'Waspada';
    mascotSpeech = 'Pengeluaranmu mendekati batas anggaran. Tetap cermat memilih prioritas harian.';
  }

  const badges: BadgeItem[] = [
    {
      id: 'badge-1',
      code: '1',
      title: 'Langkah Pertama',
      description: 'Mencapai 1 hari streak mencatat',
      unlocked: cleanDays >= 1,
    },
    {
      id: 'badge-7',
      code: '7',
      title: 'Pekan Disiplin',
      description: 'Mencapai 7 hari streak berturut-turut',
      unlocked: cleanDays >= 7,
    },
    {
      id: 'badge-14',
      code: '14',
      title: 'Dua Pekan Stabil',
      description: 'Mencapai 14 hari streak mencatat',
      unlocked: cleanDays >= 14,
    },
    {
      id: 'badge-30',
      code: '30',
      title: 'Sebulan Konsisten',
      description: 'Mencapai 30 hari streak aktif',
      unlocked: cleanDays >= 30,
    },
    {
      id: 'badge-90',
      code: '90',
      title: 'Master Finansial',
      description: 'Mencapai 90 hari streak aktif',
      unlocked: cleanDays >= 90,
    },
    {
      id: 'badge-tx',
      code: '05',
      title: 'Rajin Mencatat',
      description: 'Minimal 5 transaksi tercatat',
      unlocked: txCount >= 5,
    },
    {
      id: 'badge-wallet',
      code: 'W5',
      title: 'Kolektor Dompet',
      description: 'Mengelola minimal 5 dompet aktif',
      unlocked: walletCount >= 5,
    },
    {
      id: 'badge-goal',
      code: 'TG',
      title: 'Pengejar Target',
      description: 'Memiliki minimal 2 target tabungan',
      unlocked: goalCount >= 2,
    },
    {
      id: 'badge-safe',
      code: '100%',
      title: 'Anggaran Aman',
      description: 'Pengeluaran masih di bawah 80% batas bulanan',
      unlocked: budgetRatio > 0 && budgetRatio < 0.8,
    },
    {
      id: 'badge-save',
      code: '+10',
      title: 'Konsisten Hemat',
      description: 'Aktif mencatat dengan perisai streak gratis',
      unlocked: cleanDays >= 10,
    },
  ];

  return {
    level: currentStage.level,
    stageLabel: `Lv${currentStage.level} · ${currentStage.name}`,
    stageName: currentStage.name,
    healthLabel,
    shieldLabel: 'Aktif · Gratis (2/bln)',
    mascotSpeech,
    nextStageLabel: nextStage?.name ?? null,
    daysToNextStage,
    progressPercent,
    badges,
  };
}
