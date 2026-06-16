// Pure care-task scheduling engine. Watering, fertilizing, repotting (and the
// optional mist/rotate/prune kinds) all flow through these functions — there is
// no per-feature scheduling code. Everything here is deterministic and unit-tested.

import { CareTask, Hemisphere, MoistureFeedback, Plant, TaskKind } from '@/types';
import {
  DateOnly,
  addDays,
  addMonths,
  diffDays,
  isBefore,
  isOnOrBefore,
  maxDate,
  todayISO,
} from '@/lib/dates';
import {
  isGrowingSeason,
  nextGrowingSeasonStart,
  seasonMultiplier,
} from '@/lib/season';
import { TaskSuggestion, taskDef } from '@/lib/taskDefinitions';
import { effectiveWaterIntervalDays } from '@/lib/watering';

const MIN_DAYS = 2;
const MAX_DAYS = 45;

function clampDays(n: number): number {
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(n)));
}

export function suggestTask(plant: Plant, kind: TaskKind): TaskSuggestion {
  return taskDef(kind).suggest(plant);
}

/** Next due date for a task scheduled from `fromDate`. null when disabled. */
export function computeNextDue(
  task: CareTask,
  fromDate: DateOnly,
  hemisphere: Hemisphere
): DateOnly | null {
  if (!task.enabled) return null;
  const def = taskDef(task.kind);

  if (def.cadenceUnit === 'months') {
    return addMonths(fromDate, task.baseCadence);
  }

  // Day-cadence tasks:
  if (def.seasonGated) {
    let candidate = addDays(fromDate, task.baseCadence);
    if (!isGrowingSeason(candidate, hemisphere)) {
      candidate = nextGrowingSeasonStart(candidate, hemisphere);
    }
    return candidate;
  }

  if (def.seasonScalesInterval) {
    const eff = effectiveWaterIntervalDays(
      task.baseCadence,
      seasonMultiplier(fromDate, hemisphere)
    );
    return addDays(fromDate, eff);
  }

  return addDays(fromDate, task.baseCadence);
}

/** Adaptive cadence nudge from soil-moisture feedback. */
export function nudgedCadence(
  base: number,
  feedback: MoistureFeedback,
  wasLate: boolean
): number {
  if (feedback === 'dry') {
    // If the task was done late, dryness reflects the delay, not too-long a
    // cadence — don't shorten.
    if (wasLate) return base;
    return clampDays(base * 0.92);
  }
  if (feedback === 'wet') {
    return clampDays(base * 1.08);
  }
  return base;
}

export interface CompleteResult {
  task: CareTask;
}

/** Mark a task done on `when`, applying adaptive tuning, and reschedule. */
export function completeTask(
  task: CareTask,
  when: DateOnly,
  hemisphere: Hemisphere,
  feedback?: MoistureFeedback,
  nowTs?: string
): CareTask {
  const def = taskDef(task.kind);
  let baseCadence = task.baseCadence;
  let cadenceOverridden = task.cadenceOverridden;

  if (def.adaptive && feedback) {
    const wasLate = task.nextDueAt ? isBefore(task.nextDueAt, when) : false;
    const nb = nudgedCadence(baseCadence, feedback, wasLate);
    if (nb !== baseCadence) {
      baseCadence = nb;
      cadenceOverridden = true;
    }
  }

  const updated: CareTask = {
    ...task,
    baseCadence,
    cadenceOverridden,
    lastDoneAt: when,
    updatedAt: nowTs ?? new Date().toISOString(),
  };
  updated.nextDueAt = computeNextDue(updated, when, hemisphere);
  return updated;
}

/** "Not yet" — push the due date out and gently lengthen the cadence. */
export function deferTask(
  task: CareTask,
  hemisphere: Hemisphere,
  today: DateOnly = todayISO(),
  nowTs?: string
): CareTask {
  const base = task.baseCadence;
  const pushDays = Math.min(3, Math.ceil(base * 0.25));
  const from = task.nextDueAt ? maxDate(today, task.nextDueAt) : today;
  return {
    ...task,
    baseCadence: clampDays(base * 1.1),
    cadenceOverridden: true,
    nextDueAt: addDays(from, pushDays),
    updatedAt: nowTs ?? new Date().toISOString(),
  };
}

export function isDue(task: CareTask, today: DateOnly = todayISO()): boolean {
  return !!(task.enabled && task.nextDueAt && isOnOrBefore(task.nextDueAt, today));
}

export function isOverdue(task: CareTask, today: DateOnly = todayISO()): boolean {
  return !!(task.enabled && task.nextDueAt && isBefore(task.nextDueAt, today));
}

/** Tasks whose next-due falls on or before `endDate` (includes overdue). */
export function tasksDueWithin(
  tasks: CareTask[],
  endDate: DateOnly,
  kind?: TaskKind
): CareTask[] {
  return tasks
    .filter((t) => t.enabled && !t.deletedAt && t.nextDueAt && isOnOrBefore(t.nextDueAt, endDate))
    .filter((t) => (kind ? t.kind === kind : true))
    .sort((a, b) => diffDays(b.nextDueAt!, a.nextDueAt!)); // ascending: soonest/most overdue first
}
