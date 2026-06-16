import { DateOnly, addDays, todayISO } from '@/lib/dates';

export type OverviewWindow = 'day' | 'week' | 'month';

export const OVERVIEW_WINDOWS: { key: OverviewWindow; label: string }[] = [
  { key: 'day', label: 'Day' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

/** Inclusive end date for an overview window. Overdue tasks are always
 *  included because filters use `nextDueAt <= end`. */
export function windowEnd(window: OverviewWindow, today: DateOnly = todayISO()): DateOnly {
  switch (window) {
    case 'day':
      return today;
    case 'week':
      return addDays(today, 7);
    case 'month':
      return addDays(today, 30);
  }
}
