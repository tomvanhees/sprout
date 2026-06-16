import { addDays, addMonths, diffDays, dueLabel, isBefore, maxDate } from '@/lib/dates';

describe('date-only arithmetic', () => {
  it('adds days across month boundaries', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('adds months and clamps month-length overflow', () => {
    expect(addMonths('2026-06-15', 12)).toBe('2027-06-15');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28'); // no Feb 31
  });

  it('computes whole-day differences', () => {
    expect(diffDays('2026-06-01', '2026-06-08')).toBe(7);
    expect(diffDays('2026-06-08', '2026-06-01')).toBe(-7);
  });

  it('survives a DST-style window without off-by-one (date-only is tz-stable)', () => {
    // late March is a northern DST transition; date math must stay exact
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
  });

  it('isBefore and maxDate behave', () => {
    expect(isBefore('2026-06-01', '2026-06-02')).toBe(true);
    expect(maxDate('2026-06-01', '2026-06-02')).toBe('2026-06-02');
  });

  it('produces friendly due labels', () => {
    expect(dueLabel('2026-06-15', '2026-06-15')).toBe('Today');
    expect(dueLabel('2026-06-16', '2026-06-15')).toBe('Tomorrow');
    expect(dueLabel('2026-06-14', '2026-06-15')).toBe('1 day overdue');
  });
});
