import { getDb, nowIso } from './db';
import type { ListItem, ListKind } from './types';

export function clean(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ');
}

/** All items of a kind, most-used first so the right name is usually at the top. */
export async function getList(kind: ListKind): Promise<ListItem[]> {
  const db = await getDb();
  return db.getAllAsync<ListItem>(
    `SELECT * FROM list_items WHERE kind = ?
     ORDER BY use_count DESC, last_used_at DESC, value ASC`,
    kind
  );
}

export async function getListValues(kind: ListKind): Promise<string[]> {
  return (await getList(kind)).map((i) => i.value);
}

/** Record that a value was used on a form. Adds it if new. */
export async function touch(kind: ListKind, value: string | null | undefined): Promise<void> {
  const v = clean(value);
  if (!v) return;
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO list_items (kind, value, use_count, last_used_at) VALUES (?, ?, 1, ?)
     ON CONFLICT(kind, value) DO UPDATE SET use_count = use_count + 1, last_used_at = excluded.last_used_at`,
    kind,
    v,
    nowIso()
  );
}

export async function addItem(kind: ListKind, value: string): Promise<void> {
  const v = clean(value);
  if (!v) throw new Error('Enter a value first.');
  const db = await getDb();
  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM list_items WHERE kind = ? AND value = ?',
    kind,
    v
  );
  if (existing) throw new Error(`“${v}” is already on the list.`);
  await db.runAsync('INSERT INTO list_items (kind, value) VALUES (?, ?)', kind, v);
}

export async function renameItem(id: number, value: string): Promise<void> {
  const v = clean(value);
  if (!v) throw new Error('Name can’t be empty.');
  const db = await getDb();
  const item = await db.getFirstAsync<ListItem>('SELECT * FROM list_items WHERE id = ?', id);
  if (!item) return;
  const clash = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM list_items WHERE kind = ? AND value = ? AND id != ?',
    item.kind,
    v,
    id
  );
  if (clash) throw new Error(`“${v}” is already on the list.`);
  await db.runAsync('UPDATE list_items SET value = ? WHERE id = ?', v, id);
}

export async function removeItem(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM list_items WHERE id = ?', id);
}

export async function listCounts(): Promise<Record<ListKind, number>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ kind: ListKind; n: number }>(
    'SELECT kind, COUNT(*) AS n FROM list_items GROUP BY kind'
  );
  const out: Record<ListKind, number> = { staff: 0, worker: 0, asset: 0, location: 0, project: 0 };
  for (const r of rows) out[r.kind] = r.n;
  return out;
}
