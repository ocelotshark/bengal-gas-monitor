/**
 * Browser-preview database. The tablet app uses expo-sqlite; browsers can't run
 * that without special server headers, so the web build uses sql.js (SQLite
 * compiled to JavaScript) and saves a copy in localStorage after every change.
 * Same SQL, same schema — only the storage underneath differs.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { MIGRATIONS } from './migrations';
import { seedPreview } from './seed';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const initSqlJs = require('sql.js/dist/sql-asm.js') as typeof import('sql.js').default;

const KEY = 'bengal-gas-monitor:preview-db';
type Param = string | number | null;

function load(): Uint8Array | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const bin = atob(raw);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function save(bytes: Uint8Array) {
  try {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    localStorage.setItem(KEY, btoa(bin));
  } catch {
    // Storage blocked or full — the preview still works for this visit.
  }
}

export function resetPreview() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  location.reload();
}

async function open(): Promise<SQLiteDatabase> {
  const SQL = await initSqlJs();
  const existing = load();
  const raw = existing ? new SQL.Database(existing) : new SQL.Database();
  let inTx = 0;
  const persist = () => {
    if (!inTx) save(raw.export());
  };
  const norm = (params: unknown[]): Param[] =>
    (params.length === 1 && Array.isArray(params[0]) ? (params[0] as unknown[]) : params).map((p) =>
      p === undefined ? null : typeof p === 'boolean' ? Number(p) : (p as Param)
    );

  function all<T>(sql: string, params: unknown[]): T[] {
    const stmt = raw.prepare(sql);
    try {
      stmt.bind(norm(params));
      const rows: T[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as T);
      return rows;
    } finally {
      stmt.free();
    }
  }

  const db = {
    async execAsync(sql: string) {
      raw.exec(sql);
      persist();
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]) {
      return all<T>(sql, params);
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]) {
      return all<T>(sql, params)[0] ?? null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      raw.run(sql, norm(params));
      const id = raw.exec('SELECT last_insert_rowid()')[0]?.values[0]?.[0] ?? 0;
      const changes = raw.getRowsModified();
      persist();
      return { lastInsertRowId: Number(id), changes };
    },
    async withTransactionAsync(task: () => Promise<void>) {
      raw.exec('BEGIN');
      inTx++;
      try {
        await task();
        inTx--;
        raw.exec('COMMIT');
      } catch (e) {
        inTx--;
        raw.exec('ROLLBACK');
        throw e;
      }
      persist();
    },
  };

  const v = Number(raw.exec('PRAGMA user_version')[0]?.values[0]?.[0] ?? 0);
  for (let i = v; i < MIGRATIONS.length; i++) {
    await db.withTransactionAsync(async () => {
      raw.exec(MIGRATIONS[i]);
      raw.exec(`PRAGMA user_version = ${i + 1}`);
    });
  }
  if (!existing) {
    await seedPreview(db as unknown as SQLiteDatabase);
    persist();
  }
  return db as unknown as SQLiteDatabase;
}

let dbPromise: Promise<SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLiteDatabase> {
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
