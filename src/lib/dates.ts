// Date helpers. "Due" dates are date-only (YYYY-MM-DD) and computed in the
// device's local time. We anchor parsing at local noon so adding/subtracting
// days never lands on a DST transition boundary and shifts the calendar day.

export type DateOnly = string; // 'YYYY-MM-DD'

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/** Format a Date as a local date-only string. */
export function toDateOnly(d: Date): DateOnly {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today as a local date-only string. */
export function todayISO(): DateOnly {
  return toDateOnly(new Date());
}

/** Full ISO timestamp (for event/`updatedAt` fields). */
export function nowTimestamp(): string {
  return new Date().toISOString();
}

/** Parse a date-only string to a local Date anchored at noon. */
export function parseDateOnly(s: DateOnly): Date {
  const [y, m, d] = s.split('-').map((p) => parseInt(p, 10));
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(s: DateOnly, days: number): DateOnly {
  const d = parseDateOnly(s);
  d.setDate(d.getDate() + days);
  return toDateOnly(d);
}

export function addMonths(s: DateOnly, months: number): DateOnly {
  const d = parseDateOnly(s);
  const targetMonthDay = d.getDate();
  d.setMonth(d.getMonth() + months);
  // Guard against month-length overflow (e.g. Jan 31 + 1mo).
  if (d.getDate() < targetMonthDay) {
    d.setDate(0);
  }
  return toDateOnly(d);
}

/** Whole days from `a` to `b` (b - a). Negative if b is before a. */
export function diffDays(a: DateOnly, b: DateOnly): number {
  const ms = parseDateOnly(b).getTime() - parseDateOnly(a).getTime();
  return Math.round(ms / 86400000);
}

export function isBefore(a: DateOnly, b: DateOnly): boolean {
  return diffDays(a, b) > 0; // a is before b ⟺ (b - a) > 0
}

export function isOnOrBefore(a: DateOnly, b: DateOnly): boolean {
  return diffDays(a, b) >= 0;
}

/** The later (max) of two date-only strings. */
export function maxDate(a: DateOnly, b: DateOnly): DateOnly {
  return diffDays(a, b) >= 0 ? b : a;
}

/** Human-friendly relative label for a due date vs today. */
export function dueLabel(due: DateOnly, today: DateOnly = todayISO()): string {
  const d = diffDays(today, due);
  if (d < 0) return d === -1 ? '1 day overdue' : `${-d} days overdue`;
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d < 7) return `In ${d} days`;
  if (d < 14) return 'In 1 week';
  if (d < 30) return `In ${Math.round(d / 7)} weeks`;
  if (d < 60) return 'In 1 month';
  return `In ${Math.round(d / 30)} months`;
}
