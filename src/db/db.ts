import * as SQLite from 'expo-sqlite';

const DB_NAME = 'bengal-gas-monitor.db';

/**
 * Ordered schema migrations. Append only — never edit a shipped entry.
 * PRAGMA user_version tracks how many have been applied.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE list_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    value TEXT NOT NULL COLLATE NOCASE,
    use_count INTEGER NOT NULL DEFAULT 0,
    last_used_at TEXT,
    UNIQUE(kind, value)
  );
  CREATE INDEX idx_list_kind ON list_items(kind);

  CREATE TABLE checkouts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset TEXT NOT NULL COLLATE NOCASE,
    issued_on TEXT NOT NULL,
    location TEXT NOT NULL,
    job_number TEXT,
    project TEXT,
    issued_by TEXT NOT NULL,
    issued_to TEXT NOT NULL,
    issue_signature TEXT NOT NULL,
    returned_on TEXT,
    returned_by TEXT,
    received_by TEXT,
    damaged INTEGER,
    comments TEXT,
    return_signature TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX idx_checkouts_asset ON checkouts(asset);
  CREATE INDEX idx_checkouts_issued_on ON checkouts(issued_on);
  -- A monitor can only be out once at a time.
  CREATE UNIQUE INDEX idx_checkouts_one_open ON checkouts(asset) WHERE returned_on IS NULL;

  CREATE TABLE prefs (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
];

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version += 1;
  }
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export function nowIso(): string {
  return new Date().toISOString();
}
