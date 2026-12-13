export interface DailyStreakState {
  streakDays: number;
  lastStreakDateYMD: string | null;
}

export interface StreakRecordResult {
  nextState: DailyStreakState;
  isFirstTransactionToday: boolean;
  deltaDays: number;
  didReset: boolean;
}

export function formatCalendarYMD(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addCalendarDaysYMD(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays, 0, 0, 0, 0);
  return formatCalendarYMD(dt);
}

export function diffCalendarDays(fromYMD: string, toYMD: string): number {
  const [fy, fm, fd] = fromYMD.split('-').map(Number);
  const [ty, tm, td] = toYMD.split('-').map(Number);
  const fromMidnight = new Date(fy, (fm || 1) - 1, fd || 1, 0, 0, 0, 0).getTime();
  const toMidnight = new Date(ty, (tm || 1) - 1, td || 1, 0, 0, 0, 0).getTime();
  return Math.round((toMidnight - fromMidnight) / (1000 * 60 * 60 * 24));
}

/**
 * Default seed keeps a 14-day streak active up to yesterday so the user's
 * first recorded transaction today visibly earns Day 15 (+1 hari).
 */
export function createInitialStreakState(referenceDate: Date = new Date()): DailyStreakState {
  const todayYMD = formatCalendarYMD(referenceDate);
  return {
    streakDays: 14,
    lastStreakDateYMD: addCalendarDaysYMD(todayYMD, -1),
  };
}

/**
 * Standard daily streak transition:
 * - Same calendar day as lastStreakDateYMD: no increment, no first-of-day notification.
 * - Exactly 1 calendar day after lastStreakDateYMD: +1 day consecutive streak.
 * - First ever or >= 2 calendar days gap: streak starts/resets at 1 day.
 */
export function recordDailyTransactionStreak(
  current: DailyStreakState,
  now: Date = new Date()
): StreakRecordResult {
  const todayYMD = formatCalendarYMD(now);

  if (current.lastStreakDateYMD === todayYMD) {
    return {
      nextState: current,
      isFirstTransactionToday: false,
      deltaDays: 0,
      didReset: false,
    };
  }

  if (!current.lastStreakDateYMD) {
    return {
      nextState: {
        streakDays: 1,
        lastStreakDateYMD: todayYMD,
      },
      isFirstTransactionToday: true,
      deltaDays: 1,
      didReset: false,
    };
  }

  const gapDays = diffCalendarDays(current.lastStreakDateYMD, todayYMD);

  if (gapDays === 1) {
    return {
      nextState: {
        streakDays: Math.max(1, current.streakDays + 1),
        lastStreakDateYMD: todayYMD,
      },
      isFirstTransactionToday: true,
      deltaDays: 1,
      didReset: false,
    };
  }

  if (gapDays < 0) {
    // Clock moved backwards relative to stored date: treat as already recorded today safely
    return {
      nextState: current,
      isFirstTransactionToday: false,
      deltaDays: 0,
      didReset: false,
    };
  }

  // Gap >= 2 days breaks previous streak and restarts at day 1
  return {
    nextState: {
      streakDays: 1,
      lastStreakDateYMD: todayYMD,
    },
    isFirstTransactionToday: true,
    deltaDays: 1,
    didReset: true,
  };
}
