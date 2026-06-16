import * as SQLite from 'expo-sqlite';
import {
  CareEvent,
  CareTask,
  DEFAULT_SETTINGS,
  Plant,
  Room,
  Settings,
} from '@/types';
import { runMigrations } from '@/db/migrations';

let db: SQLite.SQLiteDatabase | null = null;

export function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync('sprout.db');
    db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    runMigrations(db);
    ensureSettingsRow(db);
  }
  return db;
}

// --- mappers --------------------------------------------------------------

const bool = (v: unknown): boolean => v === 1 || v === true;
const intB = (v: boolean): number => (v ? 1 : 0);

function toRoom(r: any): Room {
  return { id: r.id, name: r.name, createdAt: r.createdAt, updatedAt: r.updatedAt, deletedAt: r.deletedAt ?? null };
}
function toPlant(r: any): Plant {
  return {
    id: r.id,
    roomId: r.roomId ?? null,
    name: r.name,
    photoUri: r.photoUri ?? null,
    speciesId: r.speciesId ?? null,
    speciesCatalogVersion: r.speciesCatalogVersion ?? null,
    heightCm: r.heightCm,
    thirst: r.thirst,
    light: r.light,
    soil: r.soil,
    potDiameterCm: r.potDiameterCm,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    deletedAt: r.deletedAt ?? null,
  };
}
function toTask(r: any): CareTask {
  return {
    id: r.id,
    plantId: r.plantId,
    kind: r.kind,
    enabled: bool(r.enabled),
    baseCadence: r.baseCadence,
    cadenceOverridden: bool(r.cadenceOverridden),
    amountMl: r.amountMl ?? null,
    lastDoneAt: r.lastDoneAt ?? null,
    nextDueAt: r.nextDueAt ?? null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    deletedAt: r.deletedAt ?? null,
  };
}
function toEvent(r: any): CareEvent {
  return {
    id: r.id,
    plantId: r.plantId,
    taskId: r.taskId ?? null,
    kind: r.kind ?? null,
    type: r.type,
    at: r.at,
    amountMl: r.amountMl ?? null,
    feedback: r.feedback ?? null,
    potDiameterCm: r.potDiameterCm ?? null,
    note: r.note ?? null,
    photoUri: r.photoUri ?? null,
    updatedAt: r.updatedAt,
    deletedAt: r.deletedAt ?? null,
  };
}

function ensureSettingsRow(database: SQLite.SQLiteDatabase): void {
  const row = database.getFirstSync<any>('SELECT * FROM settings WHERE id = 1');
  if (!row) {
    database.runSync(
      'INSERT INTO settings (id, hemisphere, notificationsEnabled, reminderHour) VALUES (1, ?, ?, ?)',
      DEFAULT_SETTINGS.hemisphere,
      intB(DEFAULT_SETTINGS.notificationsEnabled),
      DEFAULT_SETTINGS.reminderHour
    );
  }
}

// --- reads ----------------------------------------------------------------

export interface AllData {
  rooms: Room[];
  plants: Plant[];
  tasks: CareTask[];
  events: CareEvent[];
  settings: Settings;
}

/** Load all live (non-deleted) records into memory. */
export function loadAll(): AllData {
  const d = getDb();
  const rooms = d.getAllSync<any>('SELECT * FROM rooms WHERE deletedAt IS NULL ORDER BY name').map(toRoom);
  const plants = d.getAllSync<any>('SELECT * FROM plants WHERE deletedAt IS NULL ORDER BY name').map(toPlant);
  const tasks = d.getAllSync<any>('SELECT * FROM tasks WHERE deletedAt IS NULL').map(toTask);
  const events = d
    .getAllSync<any>('SELECT * FROM events WHERE deletedAt IS NULL ORDER BY at DESC')
    .map(toEvent);
  return { rooms, plants, tasks, events, settings: getSettings() };
}

export function getSettings(): Settings {
  const d = getDb();
  const r = d.getFirstSync<any>('SELECT * FROM settings WHERE id = 1');
  if (!r) return { ...DEFAULT_SETTINGS };
  return {
    hemisphere: r.hemisphere,
    notificationsEnabled: bool(r.notificationsEnabled),
    reminderHour: r.reminderHour,
  };
}

// --- writes ---------------------------------------------------------------

export function saveSettings(s: Settings): void {
  getDb().runSync(
    'UPDATE settings SET hemisphere = ?, notificationsEnabled = ?, reminderHour = ? WHERE id = 1',
    s.hemisphere,
    intB(s.notificationsEnabled),
    s.reminderHour
  );
}

export function upsertRoom(r: Room): void {
  getDb().runSync(
    `INSERT INTO rooms (id, name, createdAt, updatedAt, deletedAt) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, updatedAt = excluded.updatedAt, deletedAt = excluded.deletedAt`,
    r.id,
    r.name,
    r.createdAt,
    r.updatedAt,
    r.deletedAt ?? null
  );
}

export function upsertPlant(p: Plant): void {
  getDb().runSync(
    `INSERT INTO plants (id, roomId, name, photoUri, speciesId, speciesCatalogVersion, heightCm, thirst, light, soil, potDiameterCm, createdAt, updatedAt, deletedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       roomId = excluded.roomId, name = excluded.name, photoUri = excluded.photoUri,
       speciesId = excluded.speciesId, speciesCatalogVersion = excluded.speciesCatalogVersion,
       heightCm = excluded.heightCm, thirst = excluded.thirst, light = excluded.light,
       soil = excluded.soil, potDiameterCm = excluded.potDiameterCm,
       updatedAt = excluded.updatedAt, deletedAt = excluded.deletedAt`,
    p.id,
    p.roomId ?? null,
    p.name,
    p.photoUri ?? null,
    p.speciesId ?? null,
    p.speciesCatalogVersion ?? null,
    p.heightCm,
    p.thirst,
    p.light,
    p.soil,
    p.potDiameterCm,
    p.createdAt,
    p.updatedAt,
    p.deletedAt ?? null
  );
}

export function upsertTask(t: CareTask): void {
  getDb().runSync(
    `INSERT INTO tasks (id, plantId, kind, enabled, baseCadence, cadenceOverridden, amountMl, lastDoneAt, nextDueAt, createdAt, updatedAt, deletedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       enabled = excluded.enabled, baseCadence = excluded.baseCadence,
       cadenceOverridden = excluded.cadenceOverridden, amountMl = excluded.amountMl,
       lastDoneAt = excluded.lastDoneAt, nextDueAt = excluded.nextDueAt,
       updatedAt = excluded.updatedAt, deletedAt = excluded.deletedAt`,
    t.id,
    t.plantId,
    t.kind,
    intB(t.enabled),
    t.baseCadence,
    intB(t.cadenceOverridden),
    t.amountMl ?? null,
    t.lastDoneAt ?? null,
    t.nextDueAt ?? null,
    t.createdAt,
    t.updatedAt,
    t.deletedAt ?? null
  );
}

export function insertEvent(e: CareEvent): void {
  getDb().runSync(
    `INSERT INTO events (id, plantId, taskId, kind, type, at, amountMl, feedback, potDiameterCm, note, photoUri, updatedAt, deletedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    e.id,
    e.plantId,
    e.taskId ?? null,
    e.kind ?? null,
    e.type,
    e.at,
    e.amountMl ?? null,
    e.feedback ?? null,
    e.potDiameterCm ?? null,
    e.note ?? null,
    e.photoUri ?? null,
    e.updatedAt,
    e.deletedAt ?? null
  );
}

/** Soft-delete a record (tombstone) so a future sync can detect removal. */
export function softDelete(table: 'rooms' | 'plants' | 'tasks' | 'events', id: string, when: string): void {
  getDb().runSync(`UPDATE ${table} SET deletedAt = ?, updatedAt = ? WHERE id = ?`, when, when, id);
}

export function softDeleteTasksForPlant(plantId: string, when: string): void {
  getDb().runSync('UPDATE tasks SET deletedAt = ?, updatedAt = ? WHERE plantId = ? AND deletedAt IS NULL', when, when, plantId);
}

/** Replace the entire database contents (used by import). Runs in a transaction. */
export function replaceAll(data: Omit<AllData, 'settings'> & { settings: Settings }): void {
  const d = getDb();
  d.withTransactionSync(() => {
    d.execSync('DELETE FROM rooms; DELETE FROM plants; DELETE FROM tasks; DELETE FROM events;');
    for (const r of data.rooms) upsertRoom(r);
    for (const p of data.plants) upsertPlant(p);
    for (const t of data.tasks) upsertTask(t);
    for (const e of data.events) insertEvent(e);
    saveSettings(data.settings);
  });
}

/** Read every row including tombstones — used by export. */
export function exportAll(): AllData {
  const d = getDb();
  return {
    rooms: d.getAllSync<any>('SELECT * FROM rooms').map(toRoom),
    plants: d.getAllSync<any>('SELECT * FROM plants').map(toPlant),
    tasks: d.getAllSync<any>('SELECT * FROM tasks').map(toTask),
    events: d.getAllSync<any>('SELECT * FROM events').map(toEvent),
    settings: getSettings(),
  };
}
