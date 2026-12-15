import { getDatabase, nowIso } from './database';
import type { MemoryItem, MemoryKind } from './types';

function normalizeValue(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export async function listMemory(kind: MemoryKind, query = ''): Promise<MemoryItem[]> {
  const db = await getDatabase();
  const q = normalizeValue(query);
  if (!q) {
    return db.getAllAsync<MemoryItem>(
      `SELECT * FROM memory_items WHERE kind = ? ORDER BY value COLLATE NOCASE ASC`,
      kind
    );
  }
  return db.getAllAsync<MemoryItem>(
    `SELECT * FROM memory_items
     WHERE kind = ? AND value LIKE ? COLLATE NOCASE
     ORDER BY value COLLATE NOCASE ASC
     LIMIT 40`,
    kind,
    `%${q}%`
  );
}

export async function rememberValue(kind: MemoryKind, value: string): Promise<void> {
  const cleaned = normalizeValue(value);
  if (!cleaned) return;
  const db = await getDatabase();
  const stamp = nowIso();
  await db.runAsync(
    `INSERT INTO memory_items (kind, value, created_at, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(kind, value) DO UPDATE SET updated_at = excluded.updated_at`,
    kind,
    cleaned,
    stamp,
    stamp
  );
}

export async function addMemory(kind: MemoryKind, value: string): Promise<void> {
  await rememberValue(kind, value);
}

export async function updateMemory(id: number, value: string): Promise<void> {
  const cleaned = normalizeValue(value);
  if (!cleaned) throw new Error('Value is required');
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE memory_items SET value = ?, updated_at = ? WHERE id = ?`,
    cleaned,
    nowIso(),
    id
  );
}

export async function deleteMemory(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM memory_items WHERE id = ?`, id);
}

export async function rememberIssuanceMemory(input: {
  assetId: string;
  issuerName: string;
  receiverName: string;
  projectName?: string | null;
}): Promise<void> {
  await Promise.all([
    rememberValue('asset', input.assetId),
    rememberValue('issuer', input.issuerName),
    rememberValue('receiver', input.receiverName),
    input.projectName ? rememberValue('project', input.projectName) : Promise.resolve(),
  ]);
}
