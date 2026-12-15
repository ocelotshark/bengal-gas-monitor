import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS memory_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  value TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(kind, value)
);

CREATE TABLE IF NOT EXISTS issuances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  location TEXT NOT NULL,
  job_number TEXT,
  project_name TEXT,
  issuer_name TEXT NOT NULL,
  receiver_name TEXT NOT NULL,
  issue_signature TEXT NOT NULL,
  returned_at TEXT,
  damaged INTEGER,
  comments TEXT,
  return_receiver_name TEXT,
  return_signature TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_issuances_asset ON issuances(asset_id);
CREATE INDEX IF NOT EXISTS idx_issuances_returned ON issuances(returned_at);
CREATE INDEX IF NOT EXISTS idx_memory_kind ON memory_items(kind);
`;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('bengal-gas-monitor.db');
      await db.execAsync(SCHEMA);
      return db;
    })().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayLocalDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
