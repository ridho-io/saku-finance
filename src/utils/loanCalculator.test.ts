import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceDateByRecurringCycle,
  calculateLoanSimulation,
  computeAnnualizedRecurringTotal,
  computeNextThreeDueDates,
} from './loanCalculator';

test('calculateLoanSimulation computes annuity loan with floating step-up accurately', () => {
  const sim = calculateLoanSimulation({
    purpose: 'kpr',
    assetPrice: 800_000_000,
    downPayment: 160_000_000,
    tenorYears: 15,
    method: 'annuity',
    scheme: 'floating',
    promoRatePercent: 5.5,
    promoYears: 3,
    floatingRatePercent: 11,
  });

  assert.equal(sim.principal, 640_000_000);
  assert.equal(sim.totalMonths, 180);
  assert.ok(sim.initialMonthlyInstallment > 5_000_000 && sim.initialMonthlyInstallment < 5_500_000);
  assert.equal(sim.floatingStartsAtMonth, 37);
  assert.ok(sim.floatingMonthlyInstallment !== null);
  assert.ok(sim.floatingMonthlyInstallment! > sim.initialMonthlyInstallment);
  assert.equal(sim.yearlyBreakdown.length, 15);
  assert.equal(sim.schedule[sim.schedule.length - 1].remainingPrincipal, 0);
});

test('calculateLoanSimulation computes flat fixed loan deterministically', () => {
  const sim = calculateLoanSimulation({
    purpose: 'kendaraan',
    assetPrice: 200_000_000,
    downPayment: 50_000_000,
    tenorYears: 5,
    method: 'flat',
    scheme: 'fixed',
    promoRatePercent: 6,
    promoYears: 5,
    floatingRatePercent: 6,
  });

  assert.equal(sim.principal, 150_000_000);
  assert.equal(sim.totalMonths, 60);
  // 150jt / 60 = 2.5jt principal + (150jt * 6% / 12) = 750rb interest => 3.25jt/mo
  assert.equal(sim.initialMonthlyInstallment, 3_250_000);
  assert.equal(sim.floatingMonthlyInstallment, null);
  assert.equal(sim.totalInterest, 45_000_000);
});

test('computeNextThreeDueDates handles Bulanan, Akhir Bulan, Mingguan, and Tahunan', () => {
  const monthly = computeNextThreeDueDates('2026-12-04', 'Bulanan');
  assert.deepEqual(
    monthly.map((c) => c.iso),
    ['2026-12-04', '2027-01-04', '2027-02-04']
  );

  const monthEnd = computeNextThreeDueDates('2026-12-04', 'Akhir Bulan');
  assert.deepEqual(
    monthEnd.map((c) => c.iso),
    ['2026-12-31', '2027-01-31', '2027-02-28']
  );

  assert.equal(advanceDateByRecurringCycle('2026-12-04', 'Mingguan'), '2026-12-11');
  assert.equal(computeAnnualizedRecurringTotal(100_000, 'Bulanan'), 1_200_000);
  assert.equal(computeAnnualizedRecurringTotal(100_000, 'Mingguan'), 5_200_000);
});
