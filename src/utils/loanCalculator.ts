import type { RecurringCycle } from '../types/finance';
import { formatLocalYMD, parseLocalDateParts } from './recurringReminders';

export type LoanPurpose = 'kpr' | 'kendaraan' | 'lainnya';
export type LoanCalculationMethod = 'annuity' | 'flat';
export type LoanInterestScheme = 'fixed' | 'tiered' | 'floating';

export interface LoanSimulationInput {
  purpose: LoanPurpose;
  assetPrice: number;
  downPayment: number;
  tenorYears: number;
  method: LoanCalculationMethod;
  scheme: LoanInterestScheme;
  promoRatePercent: number;
  promoYears: number;
  floatingRatePercent: number;
}

export interface LoanMonthRow {
  month: number;
  year: number;
  installment: number;
  principal: number;
  interest: number;
  remainingPrincipal: number;
  ratePercent: number;
}

export interface LoanYearBreakdown {
  year: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  endBalance: number;
}

export interface LoanSimulationResult {
  principal: number;
  totalMonths: number;
  initialMonthlyInstallment: number;
  floatingMonthlyInstallment: number | null;
  floatingStartsAtMonth: number | null;
  totalInterest: number;
  totalPayment: number;
  payoffLabel: string;
  yearlyBreakdown: LoanYearBreakdown[];
  schedule: LoanMonthRow[];
}

const MONTH_NAMES_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const WEEKDAYS_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function calcAnnuityPayment(principal: number, annualRatePercent: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePercent / 100 / 12;
  if (r <= 0) return Math.round(principal / months);
  const factor = Math.pow(1 + r, months);
  return Math.round((principal * r * factor) / (factor - 1));
}

export function calculateLoanSimulation(
  input: LoanSimulationInput,
  startDate: Date = new Date(2026, 11, 1)
): LoanSimulationResult {
  const assetPrice = Math.max(0, Math.round(input.assetPrice));
  const downPayment = Math.max(0, Math.min(assetPrice, Math.round(input.downPayment)));
  const principal = Math.max(0, assetPrice - downPayment);
  const totalMonths = Math.max(1, Math.min(360, Math.round(input.tenorYears * 12)));
  const promoMonths =
    input.scheme === 'fixed'
      ? totalMonths
      : Math.max(1, Math.min(totalMonths, Math.round(input.promoYears * 12)));

  if (principal === 0) {
    const endD = new Date(startDate.getFullYear(), startDate.getMonth() + totalMonths, 1);
    return {
      principal: 0,
      totalMonths,
      initialMonthlyInstallment: 0,
      floatingMonthlyInstallment: null,
      floatingStartsAtMonth: null,
      totalInterest: 0,
      totalPayment: 0,
      payoffLabel: `${MONTH_NAMES_SHORT_ID[endD.getMonth()]} ${endD.getFullYear()}`,
      yearlyBreakdown: [],
      schedule: [],
    };
  }

  const schedule: LoanMonthRow[] = [];
  let remaining = principal;
  let totalInterest = 0;
  let totalPayment = 0;

  let initialMonthlyInstallment = 0;
  let floatingMonthlyInstallment: number | null = null;
  let floatingStartsAtMonth: number | null = null;

  if (input.method === 'flat') {
    const monthlyPrincipal = Math.round(principal / totalMonths);
    for (let m = 1; m <= totalMonths; m += 1) {
      const inPromo = m <= promoMonths;
      const rate = inPromo ? input.promoRatePercent : input.floatingRatePercent;
      const monthlyInterest = Math.round((principal * (rate / 100)) / 12);
      const principalPart = m === totalMonths ? remaining : Math.min(remaining, monthlyPrincipal);
      const installment = principalPart + monthlyInterest;
      remaining = Math.max(0, remaining - principalPart);

      if (m === 1) initialMonthlyInstallment = installment;
      if (!inPromo && floatingMonthlyInstallment === null && installment !== initialMonthlyInstallment) {
        floatingMonthlyInstallment = installment;
        floatingStartsAtMonth = m;
      }

      totalInterest += monthlyInterest;
      totalPayment += installment;
      schedule.push({
        month: m,
        year: Math.ceil(m / 12),
        installment,
        principal: principalPart,
        interest: monthlyInterest,
        remainingPrincipal: remaining,
        ratePercent: rate,
      });
    }
  } else {
    let activePayment = calcAnnuityPayment(principal, input.promoRatePercent, totalMonths);
    initialMonthlyInstallment = activePayment;

    for (let m = 1; m <= totalMonths; m += 1) {
      const inPromo = m <= promoMonths;
      const effectiveRate =
        input.scheme === 'tiered' && !inPromo
          ? Number(((input.promoRatePercent + input.floatingRatePercent) / 2).toFixed(2))
          : inPromo
            ? input.promoRatePercent
            : input.floatingRatePercent;

      if (m === promoMonths + 1 && input.scheme !== 'fixed') {
        const remainingMonths = totalMonths - m + 1;
        activePayment = calcAnnuityPayment(remaining, effectiveRate, remainingMonths);
        floatingMonthlyInstallment = activePayment;
        floatingStartsAtMonth = m;
      }

      const monthlyRate = effectiveRate / 100 / 12;
      const interestPart = Math.round(remaining * monthlyRate);
      let principalPart = activePayment - interestPart;
      if (m === totalMonths || principalPart > remaining) {
        principalPart = remaining;
      }
      const installment = principalPart + interestPart;
      remaining = Math.max(0, remaining - principalPart);

      totalInterest += interestPart;
      totalPayment += installment;

      schedule.push({
        month: m,
        year: Math.ceil(m / 12),
        installment,
        principal: principalPart,
        interest: interestPart,
        remainingPrincipal: remaining,
        ratePercent: effectiveRate,
      });
    }
  }

  const yearMap = new Map<number, LoanYearBreakdown>();
  for (const row of schedule) {
    const existing = yearMap.get(row.year) ?? {
      year: row.year,
      principalPaid: 0,
      interestPaid: 0,
      totalPaid: 0,
      endBalance: row.remainingPrincipal,
    };
    existing.principalPaid += row.principal;
    existing.interestPaid += row.interest;
    existing.totalPaid += row.installment;
    existing.endBalance = row.remainingPrincipal;
    yearMap.set(row.year, existing);
  }

  const payoffDate = new Date(startDate.getFullYear(), startDate.getMonth() + totalMonths - 1, 1);
  const payoffLabel = `${MONTH_NAMES_SHORT_ID[payoffDate.getMonth()]} ${payoffDate.getFullYear()}`;

  return {
    principal,
    totalMonths,
    initialMonthlyInstallment,
    floatingMonthlyInstallment,
    floatingStartsAtMonth,
    totalInterest,
    totalPayment,
    payoffLabel,
    yearlyBreakdown: Array.from(yearMap.values()),
    schedule,
  };
}

export interface NextDueDateChip {
  iso: string;
  weekdayShort: string;
  dayNumber: number;
  monthYearShort: string;
}

export function advanceDateByRecurringCycle(dateISO: string, cycle: RecurringCycle): string {
  const { year, month, day } = parseLocalDateParts(dateISO);
  if (cycle === 'Mingguan') {
    const next = new Date(year, month - 1, day + 7);
    return formatLocalYMD(next);
  }
  if (cycle === 'Tahunan') {
    const next = new Date(year + 1, month - 1, day);
    return formatLocalYMD(next);
  }
  if (cycle === 'Akhir Bulan') {
    // End of next month
    const nextMonthEnd = new Date(year, month + 1, 0);
    return formatLocalYMD(nextMonthEnd);
  }
  // 'Bulanan': keep same day clamped to month length
  const targetMonth = month; // 0-indexed next month (month is 1-based)
  const maxDayInNextMonth = new Date(year, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(day, maxDayInNextMonth);
  return formatLocalYMD(new Date(year, targetMonth, clampedDay));
}

export function computeNextThreeDueDates(
  startDateISO: string,
  cycle: RecurringCycle
): NextDueDateChip[] {
  let current = startDateISO;
  if (cycle === 'Akhir Bulan') {
    const { year, month } = parseLocalDateParts(startDateISO);
    current = formatLocalYMD(new Date(year, month, 0));
  }

  const chips: NextDueDateChip[] = [];
  for (let i = 0; i < 3; i += 1) {
    const { year, month, day } = parseLocalDateParts(current);
    const d = new Date(year, month - 1, day);
    chips.push({
      iso: current,
      weekdayShort: WEEKDAYS_SHORT_ID[d.getDay()] ?? 'Sen',
      dayNumber: d.getDate(),
      monthYearShort: `${MONTH_NAMES_SHORT_ID[d.getMonth()] ?? 'Jan'} ${String(d.getFullYear()).slice(-2)}`,
    });
    current = advanceDateByRecurringCycle(current, cycle);
  }
  return chips;
}

export function computeAnnualizedRecurringTotal(amount: number, cycle: RecurringCycle): number {
  const clean = Math.max(0, Math.round(amount));
  if (cycle === 'Mingguan') return clean * 52;
  if (cycle === 'Tahunan') return clean;
  return clean * 12;
}
