// Core domain types for Sprout.
//
// Every persisted record carries `id` (UUID), `updatedAt` and a soft-delete
// `deletedAt` so a future cloud sync can detect creates/updates/removals
// (last-write-wins merge needs timestamps + tombstones). Date-only values
// (watering/repot due) are stored as `YYYY-MM-DD` strings and compared in
// device-local time to avoid DST/timezone off-by-one bugs.

export type ThirstLevel = 'low' | 'medium' | 'high';
export type LightLevel = 'low' | 'medium' | 'bright';
export type SoilType = 'draining' | 'standard' | 'retentive';
export type Hemisphere = 'north' | 'south';

/** A care task kind. Watering, fertilizing and repotting ship in v1; the
 *  engine already supports the rest. */
export type TaskKind = 'water' | 'fertilize' | 'repot' | 'mist' | 'rotate' | 'prune';

/** Plant size tiers — presets that map to a representative height in cm.
 *  `heightCm` is the canonical stored value; the tier is derived from it. */
export type SizeTier = 'xs' | 'small' | 'medium' | 'large' | 'xl';

export interface Syncable {
  id: string;
  updatedAt: string; // ISO timestamp
  deletedAt?: string | null; // ISO timestamp tombstone, null/undefined = live
}

export interface Room extends Syncable {
  name: string;
  createdAt: string; // ISO
}

export interface Plant extends Syncable {
  /** undefined roomId means the implicit "Unsorted" bucket. */
  roomId?: string | null;
  name: string;
  photoUri?: string | null;
  speciesId?: string | null;
  /** CATALOG_VERSION at seed time, to detect stale defaults later. */
  speciesCatalogVersion?: number | null;
  /** Canonical size — approximate plant height. Tier presets write this. */
  heightCm: number;
  thirst: ThirstLevel;
  light: LightLevel;
  soil: SoilType;
  potDiameterCm: number;
  createdAt: string; // ISO
}

export interface CareTask extends Syncable {
  plantId: string;
  kind: TaskKind;
  enabled: boolean;
  /** Season-neutral interval. Unit (days/months) depends on the task kind. */
  baseCadence: number;
  /** True once hand-edited or adaptively tuned — recompute asks before replacing. */
  cadenceOverridden: boolean;
  /** Suggested water amount in ml (water task only). */
  amountMl?: number | null;
  lastDoneAt?: string | null; // date-only YYYY-MM-DD
  /** Next due date (date-only). undefined when the task is disabled/paused. */
  nextDueAt?: string | null;
  createdAt: string; // ISO
}

export type CareEventType = 'done' | 'defer' | 'note';
export type MoistureFeedback = 'dry' | 'ok' | 'wet';

export interface CareEvent extends Syncable {
  plantId: string;
  taskId?: string | null;
  kind?: TaskKind | null;
  type: CareEventType;
  at: string; // ISO timestamp
  amountMl?: number | null;
  feedback?: MoistureFeedback | null;
  potDiameterCm?: number | null;
  note?: string | null;
  photoUri?: string | null;
}

export interface Settings {
  hemisphere: Hemisphere;
  notificationsEnabled: boolean;
  reminderHour: number; // 0-23
}

export const DEFAULT_SETTINGS: Settings = {
  hemisphere: 'north',
  notificationsEnabled: false,
  reminderHour: 9,
};
