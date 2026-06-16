import { CareTask, TaskKind } from '@/types';
import {
  completeTask,
  computeNextDue,
  deferTask,
  isOverdue,
  nudgedCadence,
  tasksDueWithin,
} from '@/lib/careEngine';
import { diffDays } from '@/lib/dates';

function task(kind: TaskKind, overrides: Partial<CareTask> = {}): CareTask {
  return {
    id: `t-${kind}`,
    plantId: 'p1',
    kind,
    enabled: true,
    baseCadence: kind === 'repot' ? 12 : 7,
    cadenceOverridden: false,
    amountMl: kind === 'water' ? 200 : null,
    lastDoneAt: null,
    nextDueAt: null,
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('computeNextDue', () => {
  it('water: season-scaled days (shorter in summer)', () => {
    const summer = computeNextDue(task('water', { baseCadence: 10 }), '2026-07-01', 'north')!;
    const winter = computeNextDue(task('water', { baseCadence: 10 }), '2026-01-01', 'north')!;
    expect(diffDays('2026-07-01', summer)).toBeLessThan(10);
    expect(diffDays('2026-01-01', winter)).toBeGreaterThan(10);
  });

  it('repot: months cadence', () => {
    const due = computeNextDue(task('repot', { baseCadence: 12 }), '2026-06-15', 'north')!;
    expect(due).toBe('2027-06-15');
  });

  it('fertilize: pushed out of dormancy to next growing season', () => {
    // completing in November, +21d lands in dormancy → bump to spring
    const due = computeNextDue(task('fertilize', { baseCadence: 21 }), '2026-11-20', 'north')!;
    expect(due).toBe('2027-04-01');
  });

  it('fertilize: normal cadence during growing season', () => {
    const due = computeNextDue(task('fertilize', { baseCadence: 21 }), '2026-06-01', 'north')!;
    expect(diffDays('2026-06-01', due)).toBe(21);
  });

  it('returns null for disabled tasks', () => {
    expect(computeNextDue(task('water', { enabled: false }), '2026-06-01', 'north')).toBeNull();
  });
});

describe('adaptive tuning', () => {
  it('shortens on dry, lengthens on wet, ignores dry when late', () => {
    expect(nudgedCadence(10, 'dry', false)).toBeLessThan(10);
    expect(nudgedCadence(10, 'wet', false)).toBeGreaterThan(10);
    expect(nudgedCadence(10, 'dry', true)).toBe(10); // late → don't shorten
    expect(nudgedCadence(10, 'ok', false)).toBe(10);
  });

  it('completeTask applies the nudge and marks overridden', () => {
    const t = task('water', { baseCadence: 10, nextDueAt: '2026-07-01' });
    const done = completeTask(t, '2026-07-01', 'north', 'wet');
    expect(done.baseCadence).toBeGreaterThan(10);
    expect(done.cadenceOverridden).toBe(true);
    expect(done.lastDoneAt).toBe('2026-07-01');
    expect(done.nextDueAt).toBeTruthy();
  });

  it('completing late does not shorten on dry feedback', () => {
    const t = task('water', { baseCadence: 10, nextDueAt: '2026-06-25' });
    const done = completeTask(t, '2026-07-01', 'north', 'dry'); // 6 days late
    expect(done.baseCadence).toBe(10);
  });
});

describe('defer', () => {
  it('pushes the due date out and lengthens the cadence', () => {
    const t = task('water', { baseCadence: 8, nextDueAt: '2026-06-10' });
    const deferred = deferTask(t, 'north', '2026-06-10');
    expect(deferred.baseCadence).toBeGreaterThan(8);
    expect(diffDays('2026-06-10', deferred.nextDueAt!)).toBeGreaterThan(0);
    expect(deferred.cadenceOverridden).toBe(true);
  });
});

describe('tasksDueWithin', () => {
  const today = '2026-06-15';
  const tasks: CareTask[] = [
    task('water', { id: 'a', nextDueAt: '2026-06-10' }), // overdue
    task('water', { id: 'b', nextDueAt: '2026-06-15' }), // today
    task('fertilize', { id: 'c', nextDueAt: '2026-06-20' }), // in 5 days
    task('water', { id: 'd', nextDueAt: '2026-07-30' }), // far out
    task('water', { id: 'e', enabled: false, nextDueAt: '2026-06-11' }), // disabled
  ];

  it('includes overdue and today within the day window', () => {
    const due = tasksDueWithin(tasks, today).map((t) => t.id);
    expect(due).toEqual(['a', 'b']); // sorted ascending, disabled excluded
  });

  it('filters by kind', () => {
    const due = tasksDueWithin(tasks, '2026-06-25', 'fertilize').map((t) => t.id);
    expect(due).toEqual(['c']);
  });

  it('isOverdue is true only before today', () => {
    expect(isOverdue(task('water', { nextDueAt: '2026-06-10' }), today)).toBe(true);
    expect(isOverdue(task('water', { nextDueAt: '2026-06-15' }), today)).toBe(false);
  });
});
