import { Plant, TaskKind } from '@/types';
import { baseWaterIntervalDays, waterAmountMl } from '@/lib/watering';

export interface TaskSuggestion {
  baseCadence: number;
  amountMl?: number;
}

export interface TaskDefinition {
  kind: TaskKind;
  label: string;
  /** Short verb for the "do it" action, e.g. "Water", "Feed". */
  actionLabel: string;
  icon: string; // emoji
  cadenceUnit: 'days' | 'months';
  /** Paused entirely during dormancy (e.g. fertilizing). */
  seasonGated: boolean;
  /** Effective interval scales with season (e.g. watering). */
  seasonScalesInterval: boolean;
  /** Accepts dry/ok/wet feedback that nudges the base cadence. */
  adaptive: boolean;
  /** Tracks a water amount in ml. */
  hasAmount: boolean;
  suggest: (plant: Plant) => TaskSuggestion;
}

export const TASK_DEFINITIONS: Record<TaskKind, TaskDefinition> = {
  water: {
    kind: 'water',
    label: 'Watering',
    actionLabel: 'Water',
    icon: '💧',
    cadenceUnit: 'days',
    seasonGated: false,
    seasonScalesInterval: true,
    adaptive: true,
    hasAmount: true,
    suggest: (plant) => ({
      baseCadence: baseWaterIntervalDays(plant),
      amountMl: waterAmountMl(plant.potDiameterCm, plant.thirst),
    }),
  },
  fertilize: {
    kind: 'fertilize',
    label: 'Fertilizing',
    actionLabel: 'Feed',
    icon: '🌿',
    cadenceUnit: 'days',
    seasonGated: true,
    seasonScalesInterval: false,
    adaptive: false,
    hasAmount: false,
    suggest: () => ({ baseCadence: 21 }),
  },
  repot: {
    kind: 'repot',
    label: 'Repotting',
    actionLabel: 'Repot',
    icon: '🪴',
    cadenceUnit: 'months',
    seasonGated: false,
    seasonScalesInterval: false,
    adaptive: false,
    hasAmount: false,
    suggest: () => ({ baseCadence: 12 }),
  },
  mist: {
    kind: 'mist',
    label: 'Misting',
    actionLabel: 'Mist',
    icon: '🌫️',
    cadenceUnit: 'days',
    seasonGated: false,
    seasonScalesInterval: false,
    adaptive: false,
    hasAmount: false,
    suggest: () => ({ baseCadence: 3 }),
  },
  rotate: {
    kind: 'rotate',
    label: 'Rotating',
    actionLabel: 'Rotate',
    icon: '🔄',
    cadenceUnit: 'days',
    seasonGated: false,
    seasonScalesInterval: false,
    adaptive: false,
    hasAmount: false,
    suggest: () => ({ baseCadence: 14 }),
  },
  prune: {
    kind: 'prune',
    label: 'Pruning',
    actionLabel: 'Prune',
    icon: '✂️',
    cadenceUnit: 'days',
    seasonGated: false,
    seasonScalesInterval: false,
    adaptive: false,
    hasAmount: false,
    suggest: () => ({ baseCadence: 60 }),
  },
};

/** Task kinds created automatically for every new plant. */
export const DEFAULT_TASK_KINDS: TaskKind[] = ['water', 'fertilize', 'repot'];

/** Optional task kinds the user can add per plant. */
export const OPTIONAL_TASK_KINDS: TaskKind[] = ['mist', 'rotate', 'prune'];

export function taskDef(kind: TaskKind): TaskDefinition {
  return TASK_DEFINITIONS[kind];
}
