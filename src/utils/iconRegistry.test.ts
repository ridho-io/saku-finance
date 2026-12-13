import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ASSET_ICON_KEYS,
  normalizeIconKey,
  RECURRING_ICON_KEYS,
  SHORTCUT_ICON_KEYS,
  TARGET_ICON_KEYS,
  VALID_ICON_KEYS,
  WALLET_ICON_KEYS,
} from './iconRegistry';

test('normalizeIconKey resolves semantic keys directly and preserves Firestore 16-char limit', () => {
  for (const key of VALID_ICON_KEYS) {
    assert.ok(key.length >= 1 && key.length <= 16, `Icon key "${key}" must fit Firestore <=16 chars`);
    assert.equal(normalizeIconKey(key), key);
  }
});

test('normalizeIconKey maps legacy emojis including variation selectors to vector keys', () => {
  assert.equal(normalizeIconKey('🍔'), 'food');
  assert.equal(normalizeIconKey('☕'), 'coffee');
  assert.equal(normalizeIconKey('🏛️'), 'bank');
  assert.equal(normalizeIconKey('🏛'), 'bank');
  assert.equal(normalizeIconKey('💳'), 'card');
  assert.equal(normalizeIconKey('🔁'), 'repeat');
  assert.equal(normalizeIconKey('🎯'), 'target');
  assert.equal(normalizeIconKey('💎'), 'gem');
  assert.equal(normalizeIconKey('🛡️'), 'shield');
  assert.equal(normalizeIconKey('🏋️'), 'dumbbell');
  assert.equal(normalizeIconKey('⚡'), 'zap');
});

test('normalizeIconKey returns fallback on empty or unknown input', () => {
  assert.equal(normalizeIconKey('', 'wallet'), 'wallet');
  assert.equal(normalizeIconKey(undefined, 'repeat'), 'repeat');
  assert.equal(normalizeIconKey('unknown-icon', 'card'), 'card');
});

test('picker icon lists contain only valid registered keys', () => {
  const groups = [
    WALLET_ICON_KEYS,
    RECURRING_ICON_KEYS,
    TARGET_ICON_KEYS,
    ASSET_ICON_KEYS,
    SHORTCUT_ICON_KEYS,
  ];
  for (const group of groups) {
    assert.ok(group.length >= 6);
    for (const key of group) {
      assert.ok(VALID_ICON_KEYS.has(key));
    }
  }
});
