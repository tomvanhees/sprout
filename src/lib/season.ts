import { Hemisphere } from '@/types';
import { DateOnly, parseDateOnly } from '@/lib/dates';

export type Season = 'growing' | 'shoulder' | 'dormant';

// Northern hemisphere month → season buckets (0 = Jan ... 11 = Dec):
//   growing  Apr–Sep, shoulder Mar & Oct, dormant Nov–Feb.
// Southern hemisphere is shifted by 6 months.
const NORTH_SEASON_BY_MONTH: Season[] = [
  'dormant', // Jan
  'dormant', // Feb
  'shoulder', // Mar
  'growing', // Apr
  'growing', // May
  'growing', // Jun
  'growing', // Jul
  'growing', // Aug
  'growing', // Sep
  'shoulder', // Oct
  'dormant', // Nov
  'dormant', // Dec
];

function monthForHemisphere(month: number, hemisphere: Hemisphere): number {
  return hemisphere === 'south' ? (month + 6) % 12 : month;
}

export function seasonFor(date: DateOnly, hemisphere: Hemisphere): Season {
  const month = parseDateOnly(date).getMonth();
  return NORTH_SEASON_BY_MONTH[monthForHemisphere(month, hemisphere)];
}

/** Multiplier on daily water uptake — higher means the plant drinks faster. */
export function seasonMultiplier(date: DateOnly, hemisphere: Hemisphere): number {
  switch (seasonFor(date, hemisphere)) {
    case 'growing':
      return 1.3;
    case 'dormant':
      return 0.6;
    case 'shoulder':
    default:
      return 1.0;
  }
}

export function isGrowingSeason(date: DateOnly, hemisphere: Hemisphere): boolean {
  return seasonFor(date, hemisphere) !== 'dormant';
}

/** Date-only of the next growing-season start (Apr 1 north / Oct 1 south) on
 *  or after `from`. Used to defer season-gated tasks (e.g. fertilizing) out of
 *  dormancy. */
export function nextGrowingSeasonStart(from: DateOnly, hemisphere: Hemisphere): DateOnly {
  const d = parseDateOnly(from);
  const startMonth = hemisphere === 'south' ? 9 : 3; // Oct (9) / Apr (3), 0-indexed
  let year = d.getFullYear();
  // If we're already at/after this year's start month, and not currently
  // growing, the next start is next year.
  if (d.getMonth() > startMonth || (d.getMonth() === startMonth && d.getDate() >= 1)) {
    if (!isGrowingSeason(from, hemisphere)) {
      year += 1;
    }
  }
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${year}-${pad(startMonth + 1)}-01`;
}
