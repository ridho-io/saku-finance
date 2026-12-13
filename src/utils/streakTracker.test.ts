import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialStreakState,
  formatCalendarYMD,
  recordDailyTransactionStreak,
} from './streakTracker';

test('first transaction on consecutive day increments streak by 1 and flags first-of-day notification', () => {
  const today = new Date(2026, 10, 30, 21, 24, 0);
  const initial = createInitialStreakState(today);
  assert.equal(initial.streakDays, 14);
  assert.equal(initial.lastStreakDateYMD, '2026-11-29');

  const firstResult = recordDailyTransactionStreak(initial, today);
  assert.equal(firstResult.isFirstTransactionToday, true);
  assert.equal(firstResult.deltaDays, 1);
  assert.equal(firstResult.didReset, false);
  assert.equal(firstResult.nextState.streakDays, 15);
  assert.equal(firstResult.nextState.lastStreakDateYMD, '2026-11-30');
});

test('second transaction on same calendar day does NOT increment streak or trigger streak notification', () => {
  const todayMorning = new Date(2026, 10, 30, 9, 0, 0);
  const todayNight = new Date(2026, 10, 30, 22, 15, 0);

  const afterFirst = recordDailyTransactionStreak(
    createInitialStreakState(todayMorning),
    todayMorning
  ).nextState;

  const secondResult = recordDailyTransactionStreak(afterFirst, todayNight);
  assert.equal(secondResult.isFirstTransactionToday, false);
  assert.equal(secondResult.deltaDays, 0);
  assert.equal(secondResult.nextState.streakDays, 15);
  assert.equal(secondResult.nextState.lastStreakDateYMD, formatCalendarYMD(todayNight));
});

test('missing one or more days resets streak back to 1 on next transaction', () => {
  const nov28 = { streakDays: 14, lastStreakDateYMD: '2026-11-28' };
  const nov30 = new Date(2026, 10, 30, 10, 0, 0);

  const res = recordDailyTransactionStreak(nov28, nov30);
  assert.equal(res.isFirstTransactionToday, true);
  assert.equal(res.didReset, true);
  assert.equal(res.deltaDays, 1);
  assert.equal(res.nextState.streakDays, 1);
  assert.equal(res.nextState.lastStreakDateYMD, '2026-11-30');
});
