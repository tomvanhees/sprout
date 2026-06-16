import type { SQLiteDatabase } from 'expo-sqlite';
import { CREATE_TABLES_V1 } from '@/db/schema';

// The current database schema version. Bump this and append a migration step
// for any breaking data-model change. `user_version` tracks the applied level.
export const SCHEMA_VERSION = 1;

// Ordered migration steps. Step at index i migrates the DB from version i to
// i + 1. Step 0 creates the v1 schema.
const MIGRATIONS: ((db: SQLiteDatabase) => void)[] = [
  (db) => {
    db.execSync(CREATE_TABLES_V1);
  },
  // Future: (db) => { db.execSync('ALTER TABLE plants ADD COLUMN ...'); },
];

export function getUserVersion(db: SQLiteDatabase): number {
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

function setUserVersion(db: SQLiteDatabase, version: number): void {
  // PRAGMA does not accept bound params.
  db.execSync(`PRAGMA user_version = ${version}`);
}

/** Apply all pending migration steps up to SCHEMA_VERSION. Idempotent. */
export function runMigrations(db: SQLiteDatabase): void {
  let version = getUserVersion(db);
  while (version < SCHEMA_VERSION) {
    MIGRATIONS[version](db);
    version += 1;
    setUserVersion(db, version);
  }
}
