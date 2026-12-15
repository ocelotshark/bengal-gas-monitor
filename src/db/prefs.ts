import { getDb } from './db';

export type PrefKey = 'lastStaff' | 'overdueDays';

export async function getPref(key: PrefKey): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM prefs WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setPref(key: PrefKey, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO prefs (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value
  );
}

export const DEFAULT_OVERDUE_DAYS = 7;

export async function getOverdueDays(): Promise<number> {
  const raw = await getPref('overdueDays');
  const n = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_OVERDUE_DAYS;
}
