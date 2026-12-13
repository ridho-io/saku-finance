export interface CalendarCell {
  dateKey: string; // YYYY-MM-DD
  day: number;
  inMonth: boolean;
}

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const SHORT_MONTH_NAMES_ID = [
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

const SHORT_MONTH_NAMES_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getLocalTodayDateKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getLocalNowTimeHM(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function getLocalNowDateTimeLocal(now: Date = new Date()): string {
  return `${getLocalTodayDateKey(now)}T${getLocalNowTimeHM(now)}`;
}

export function getLocalNowDateTimeISO(now: Date = new Date()): string {
  return `${getLocalTodayDateKey(now)}T${getLocalNowTimeHM(now)}:${pad2(now.getSeconds())}`;
}

export function getLocalCurrentMonthKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function getRemainingDaysInMonth(now: Date = new Date()): number {
  const total = getDaysInMonth(now.getFullYear(), now.getMonth());
  return Math.max(1, total - now.getDate() + 1);
}

export function getLocalMonthName(
  monthIndex0: number,
  language: 'Indonesia' | 'English' = 'Indonesia',
  short = false
): string {
  const idx = ((monthIndex0 % 12) + 12) % 12;
  if (language === 'English') {
    return short ? SHORT_MONTH_NAMES_EN[idx] : MONTH_NAMES_EN[idx];
  }
  return short ? SHORT_MONTH_NAMES_ID[idx] : MONTH_NAMES_ID[idx];
}

export function formatShortDateKey(
  dateKey: string,
  language: 'Indonesia' | 'English' = 'Indonesia',
  includeYear = true
): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const month = getLocalMonthName(m - 1, language, true);
  return includeYear ? `${d} ${month} ${y}` : `${d} ${month}`;
}

export function formatCalendarMonthTitle(
  year: number,
  monthIndex0: number,
  language: 'Indonesia' | 'English' = 'Indonesia'
): string {
  return `${getLocalMonthName(monthIndex0, language, false)} ${year}`;
}

export function buildCalendarMonthGrid(year: number, monthIndex0: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex0, 1);
  const startWeekday = firstDay.getDay(); // 0 = Minggu
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex0, 0).getDate();

  const cells: CalendarCell[] = [];

  const formatKey = (y: number, m0: number, d: number) => {
    const dt = new Date(y, m0, d);
    return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
  };

  // Previous month leading cells
  for (let i = startWeekday - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    cells.push({
      dateKey: formatKey(year, monthIndex0 - 1, day),
      day,
      inMonth: false,
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateKey: formatKey(year, monthIndex0, day),
      day,
      inMonth: true,
    });
  }

  // Trailing cells to fill complete 5 or 6 rows
  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({
      dateKey: formatKey(year, monthIndex0 + 1, nextDay),
      day: nextDay,
      inMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

export function shiftDateKeyDays(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function formatFormDatePillLabel(
  dateTimeLocal: string,
  todayDateKey: string = getLocalTodayDateKey()
): string {
  const [datePart, timePartRaw = getLocalNowTimeHM()] = dateTimeLocal.split('T');
  const timeDisplay = timePartRaw.slice(0, 5).replace(':', '.');

  if (datePart === todayDateKey) {
    return `Hari ini, ${timeDisplay}`;
  }
  if (datePart === shiftDateKeyDays(todayDateKey, -1)) {
    return `Kemarin, ${timeDisplay}`;
  }

  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return dateTimeLocal;
  const monthShort = SHORT_MONTH_NAMES_ID[m - 1] ?? 'Jan';
  return `${d} ${monthShort}, ${timeDisplay}`;
}
