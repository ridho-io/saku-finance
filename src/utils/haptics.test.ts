import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HAPTIC_PATTERNS,
  isGlobalHapticsEnabled,
  isHapticsSupported,
  runWithHaptic,
  syncGlobalHapticsEnabled,
  triggerHaptic,
} from './haptics';

test('HAPTIC_PATTERNS keeps all pulses subtle and crisp', () => {
  for (const [type, pattern] of Object.entries(HAPTIC_PATTERNS)) {
    if (typeof pattern === 'number') {
      assert.ok(pattern >= 4 && pattern <= 20, `${type} single pulse should stay subtle`);
    } else {
      assert.ok(pattern.length >= 2 && pattern.length <= 4, `${type} sequence should stay short`);
      for (const ms of pattern) {
        assert.ok(ms >= 4 && ms <= 40, `${type} pulse/pause ${ms}ms should stay subtle`);
      }
    }
  }
});

test('triggerHaptic calls vibrate with matching pattern when enabled', () => {
  const calls: VibratePattern[] = [];
  const mockVibrate = (pattern: VibratePattern) => {
    calls.push(pattern);
    return true;
  };

  syncGlobalHapticsEnabled(true);
  assert.equal(triggerHaptic('toggle', { vibrate: mockVibrate }), true);
  assert.equal(triggerHaptic('dismiss', { vibrate: mockVibrate }), true);
  assert.equal(triggerHaptic('success', { vibrate: mockVibrate }), true);

  assert.deepEqual(calls, [10, 6, [10, 28, 16]]);
});

test('triggerHaptic returns false and skips vibrate when disabled globally or via option', () => {
  const calls: VibratePattern[] = [];
  const mockVibrate = (pattern: VibratePattern) => {
    calls.push(pattern);
    return true;
  };

  syncGlobalHapticsEnabled(false);
  assert.equal(isGlobalHapticsEnabled(), false);
  assert.equal(triggerHaptic('success', { vibrate: mockVibrate }), false);

  syncGlobalHapticsEnabled(true);
  assert.equal(triggerHaptic('toggle', { enabled: false, vibrate: mockVibrate }), false);
  assert.equal(calls.length, 0);
});

test('triggerHaptic fails gracefully when navigator.vibrate is missing or throws', () => {
  syncGlobalHapticsEnabled(true);
  assert.equal(isHapticsSupported({}), false);
  assert.equal(isHapticsSupported({ vibrate: () => true }), true);
  assert.equal(triggerHaptic('tap', { vibrate: null }), false);
  assert.equal(
    triggerHaptic('warning', {
      vibrate: () => {
        throw new Error('Blocked prior to user activation');
      },
    }),
    false
  );
});

test('runWithHaptic invokes haptic trigger and underlying callback cleanly', () => {
  const originalNavigator = globalThis.navigator;
  const calls: VibratePattern[] = [];
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      vibrate: (pattern: VibratePattern) => {
        calls.push(pattern);
        return true;
      },
    },
  });

  try {
    syncGlobalHapticsEnabled(true);
    let closed = false;
    const handler = runWithHaptic('dismiss', () => {
      closed = true;
    });
    handler();
    assert.equal(closed, true);
    assert.deepEqual(calls, [6]);
  } finally {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: originalNavigator,
    });
  }
});
