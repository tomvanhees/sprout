// SQLite table definitions (v1). Booleans are stored as INTEGER 0/1, dates as
// TEXT. Every table carries updatedAt + deletedAt for future sync.

export const CREATE_TABLES_V1 = `
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  deletedAt TEXT
);

CREATE TABLE IF NOT EXISTS plants (
  id TEXT PRIMARY KEY NOT NULL,
  roomId TEXT,
  name TEXT NOT NULL,
  photoUri TEXT,
  speciesId TEXT,
  speciesCatalogVersion INTEGER,
  heightCm REAL NOT NULL,
  thirst TEXT NOT NULL,
  light TEXT NOT NULL,
  soil TEXT NOT NULL,
  potDiameterCm REAL NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  deletedAt TEXT
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY NOT NULL,
  plantId TEXT NOT NULL,
  kind TEXT NOT NULL,
  enabled INTEGER NOT NULL,
  baseCadence REAL NOT NULL,
  cadenceOverridden INTEGER NOT NULL,
  amountMl REAL,
  lastDoneAt TEXT,
  nextDueAt TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  deletedAt TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY NOT NULL,
  plantId TEXT NOT NULL,
  taskId TEXT,
  kind TEXT,
  type TEXT NOT NULL,
  at TEXT NOT NULL,
  amountMl REAL,
  feedback TEXT,
  potDiameterCm REAL,
  note TEXT,
  photoUri TEXT,
  updatedAt TEXT NOT NULL,
  deletedAt TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  hemisphere TEXT NOT NULL,
  notificationsEnabled INTEGER NOT NULL,
  reminderHour INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_plant ON tasks (plantId);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks (nextDueAt);
CREATE INDEX IF NOT EXISTS idx_events_plant ON events (plantId);
`;
