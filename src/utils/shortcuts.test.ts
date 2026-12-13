import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SHORTCUTS } from '../data/mockFinance';
import {
  createCustomShortcut,
  formatShortcutSublabel,
  removeShortcutById,
} from './shortcuts';

test('createCustomShortcut builds a valid transaction preset shortcut', () => {
  const created = createCustomShortcut(
    {
      label: '  Parkir Mall  ',
      emoji: '🛵',
      type: 'expense',
      amount: 5000,
      categoryId: 'transport',
      walletId: 'gopay',
    },
    'sc-parkir'
  );

  assert.equal(created.id, 'sc-parkir');
  assert.equal(created.label, 'Parkir Mall');
  assert.equal(created.emoji, '🛵');
  assert.equal(created.action, 'transaction_preset');
  assert.equal(created.isCustom, true);
  assert.deepEqual(created.preset, {
    type: 'expense',
    amount: 5000,
    categoryId: 'transport',
    walletId: 'gopay',
    title: 'Parkir Mall',
  });
});

test('removeShortcutById deletes matching shortcut while preserving at least one', () => {
  const next = removeShortcutById(INITIAL_SHORTCUTS, 'sc-coffee');
  assert.equal(next.length, INITIAL_SHORTCUTS.length - 1);
  assert.equal(
    next.some((s) => s.id === 'sc-coffee'),
    false
  );

  const single = [INITIAL_SHORTCUTS[0]];
  assert.equal(removeShortcutById(single, INITIAL_SHORTCUTS[0].id).length, 1);
});

test('formatShortcutSublabel formats preset amounts and action hints concisely', () => {
  const byId = (id: string) => {
    const found = INITIAL_SHORTCUTS.find((s) => s.id === id);
    assert.ok(found, `Expected shortcut ${id} in INITIAL_SHORTCUTS`);
    return found;
  };

  assert.equal(formatShortcutSublabel(byId('sc-income')), 'Catat');
  assert.equal(formatShortcutSublabel(byId('sc-ai-input')), 'Suara/Struk');
  assert.equal(formatShortcutSublabel(byId('sc-coffee')), '25rb');
  assert.equal(formatShortcutSublabel(byId('sc-emoney')), 'NFC');
  assert.equal(formatShortcutSublabel(byId('sc-analytics')), 'Laporan');

  const big = createCustomShortcut(
    {
      label: 'Kos',
      emoji: '🏠',
      type: 'expense',
      amount: 1500000,
      categoryId: 'bills',
      walletId: 'bca',
    },
    'sc-kos'
  );
  assert.equal(formatShortcutSublabel(big), '1,5jt');

  const targetShortcut = createCustomShortcut(
    {
      label: 'Target',
      emoji: '🎯',
      action: 'open_targets',
    },
    'sc-targets'
  );
  assert.equal(targetShortcut.action, 'open_targets');
  assert.equal(targetShortcut.preset, undefined);
  assert.equal(formatShortcutSublabel(targetShortcut), 'Target');
});
