import {
  isGrowingSeason,
  nextGrowingSeasonStart,
  seasonFor,
  seasonMultiplier,
} from '@/lib/season';

describe('season buckets (northern hemisphere)', () => {
  it('classifies months correctly', () => {
    expect(seasonFor('2026-01-15', 'north')).toBe('dormant');
    expect(seasonFor('2026-03-15', 'north')).toBe('shoulder');
    expect(seasonFor('2026-07-15', 'north')).toBe('growing');
    expect(seasonFor('2026-10-15', 'north')).toBe('shoulder');
    expect(seasonFor('2026-12-15', 'north')).toBe('dormant');
  });

  it('shifts by six months in the southern hemisphere', () => {
    // July is winter in the south
    expect(seasonFor('2026-07-15', 'south')).toBe('dormant');
    // January is summer in the south
    expect(seasonFor('2026-01-15', 'south')).toBe('growing');
  });

  it('multiplier is higher in growing season', () => {
    expect(seasonMultiplier('2026-07-15', 'north')).toBeGreaterThan(
      seasonMultiplier('2026-01-15', 'north')
    );
  });
});

describe('next growing-season start', () => {
  it('returns spring of the following year when in dormancy (north)', () => {
    expect(nextGrowingSeasonStart('2026-12-15', 'north')).toBe('2027-04-01');
    expect(nextGrowingSeasonStart('2026-01-15', 'north')).toBe('2026-04-01');
  });

  it('uses October for the southern hemisphere', () => {
    expect(nextGrowingSeasonStart('2026-07-15', 'south')).toBe('2026-10-01');
  });

  it('isGrowingSeason matches the buckets', () => {
    expect(isGrowingSeason('2026-07-15', 'north')).toBe(true);
    expect(isGrowingSeason('2026-01-15', 'north')).toBe(false);
  });
});
