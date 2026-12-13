import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarMonthGrid,
  formatCalendarMonthTitle,
  formatFormDatePillLabel,
  shiftDateKeyDays,
} from './datePicker';

test('buildCalendarMonthGrid generates aligned 7-column calendar cells for November 2026', () => {
  const cells = buildCalendarMonthGrid(2026, 10); // November 2026 (month 0-indexed = 10)
  assert.equal(cells.length % 7, 0);
  // Nov 1, 2026 is Sunday (0), so cell 0 should be 2026-11-01
  assert.deepEqual(cells[0], { dateKey: '2026-11-01', day: 1, inMonth: true });
  const nov30 = cells.find((c) => c.dateKey === '2026-11-30');
  assert.deepEqual(nov30, { dateKey: '2026-11-30', day: 30, inMonth: true });
});

test('formatCalendarMonthTitle and shiftDateKeyDays work across month boundaries', () => {
  assert.equal(formatCalendarMonthTitle(2026, 11), 'Desember 2026');
  assert.equal(shiftDateKeyDays('2026-12-01', -1), '2026-11-30');
  assert.equal(shiftDateKeyDays('2026-11-29', -2), '2026-11-27');
});

test('formatFormDatePillLabel displays Hari ini, Kemarin, and short date cleanly', () => {
  assert.equal(formatFormDatePillLabel('2026-11-29T08:45', '2026-11-29'), 'Hari ini, 08.45');
  assert.equal(formatFormDatePillLabel('2026-11-28T20:10', '2026-11-29'), 'Kemarin, 20.10');
  assert.equal(formatFormDatePillLabel('2026-11-25T17:45', '2026-11-29'), '25 Nov, 17.45');
});
