import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSetupWizardCommit, computeMonthlyDayDueDateISO } from './setupWizard';

test('computeMonthlyDayDueDateISO selects current month if day >= today else next month', () => {
  const dec5 = new Date(2026, 11, 5, 10, 0, 0);
  assert.equal(computeMonthlyDayDueDateISO(12, dec5), '2026-12-12');
  assert.equal(computeMonthlyDayDueDateISO(5, dec5), '2026-12-05');
  assert.equal(computeMonthlyDayDueDateISO(2, dec5), '2027-01-02');
});

test('buildSetupWizardCommit maps chosen wallet, recurring bills, and settings cleanly', () => {
  const refDate = new Date(2026, 11, 9, 10, 0, 0);
  const res = buildSetupWizardCommit(
    {
      currency: 'IDR',
      walletPresetId: 'bca',
      walletName: 'BCA',
      walletType: 'bank',
      walletBalance: 300000,
      bills: [
        {
          templateId: 'electricity',
          title: 'Listrik',
          emoji: '⚡',
          categoryId: 'bills',
          dueDay: 15,
          amount: 250000,
          cardColor: '#F59E0B',
        },
        {
          templateId: 'internet',
          title: 'Internet',
          emoji: '📶',
          categoryId: 'bills',
          dueDay: 3,
          amount: 350000,
          cardColor: '#3B82F6',
        },
      ],
      remindersEnabled: true,
      reminderLeadDays: 3,
      loggingMode: 'smart_shortcuts',
    },
    'dompet-utama',
    refDate
  );

  assert.equal(res.wallet.id, 'dompet-utama');
  assert.equal(res.wallet.name, 'BCA');
  assert.equal(res.wallet.balance, 300000);
  assert.equal(res.wallet.cardDesign, 'bca');
  assert.equal(res.recurringItems.length, 2);
  assert.equal(res.recurringItems[0].nextDueDateISO, '2026-12-15');
  assert.equal(res.recurringItems[1].nextDueDateISO, '2027-01-03');
  assert.equal(res.recurringItems[0].autoLog, true);
  assert.equal(res.settingsPatch.currency, 'IDR');
  assert.equal(res.settingsPatch.remindersEnabled, true);
  assert.equal(res.settingsPatch.reminderLeadDays, 3);
  assert.ok(res.suggestedMonthlyBudget >= 1600000);
});
