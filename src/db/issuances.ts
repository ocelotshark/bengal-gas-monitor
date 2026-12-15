import { getDatabase, nowIso } from './database';
import { rememberIssuanceMemory, rememberValue } from './memory';
import type { IssuanceFilter, IssuanceRecord } from './types';

export type CreateIssueInput = {
  assetId: string;
  issuedAt: string;
  location: string;
  jobNumber?: string;
  projectName?: string;
  issuerName: string;
  receiverName: string;
  issueSignature: string;
};

export type CompleteReturnInput = {
  issuanceId: number;
  returnedAt: string;
  damaged: boolean;
  comments?: string;
  returnReceiverName: string;
  returnSignature: string;
};

function buildWhere(filter: IssuanceFilter = {}, alias = '') {
  const prefix = alias ? `${alias}.` : '';
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.status === 'issued') {
    clauses.push(`${prefix}returned_at IS NULL`);
  } else if (filter.status === 'returned') {
    clauses.push(`${prefix}returned_at IS NOT NULL`);
  }

  if (filter.receiver?.trim()) {
    clauses.push(
      `(${prefix}receiver_name LIKE ? COLLATE NOCASE OR ${prefix}return_receiver_name LIKE ? COLLATE NOCASE)`
    );
    const q = `%${filter.receiver.trim()}%`;
    params.push(q, q);
  }
  if (filter.issuer?.trim()) {
    clauses.push(`${prefix}issuer_name LIKE ? COLLATE NOCASE`);
    params.push(`%${filter.issuer.trim()}%`);
  }
  if (filter.location?.trim()) {
    clauses.push(`${prefix}location LIKE ? COLLATE NOCASE`);
    params.push(`%${filter.location.trim()}%`);
  }
  if (filter.jobNumber?.trim()) {
    clauses.push(`${prefix}job_number LIKE ? COLLATE NOCASE`);
    params.push(`%${filter.jobNumber.trim()}%`);
  }
  if (filter.project?.trim()) {
    clauses.push(`${prefix}project_name LIKE ? COLLATE NOCASE`);
    params.push(`%${filter.project.trim()}%`);
  }
  if (filter.dateFrom?.trim()) {
    clauses.push(`date(${prefix}issued_at) >= date(?)`);
    params.push(filter.dateFrom.trim());
  }
  if (filter.dateTo?.trim()) {
    clauses.push(`date(${prefix}issued_at) <= date(?)`);
    params.push(filter.dateTo.trim());
  }

  return {
    sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

export async function createIssue(input: CreateIssueInput): Promise<number> {
  const assetId = input.assetId.trim();
  const location = input.location.trim();
  const issuerName = input.issuerName.trim();
  const receiverName = input.receiverName.trim();
  if (!assetId || !location || !issuerName || !receiverName || !input.issueSignature) {
    throw new Error('Asset #, location, RECEIVED BY, ISSUED TO, and signature are required');
  }

  const db = await getDatabase();
  const open = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM issuances WHERE asset_id = ? AND returned_at IS NULL LIMIT 1`,
    assetId
  );
  if (open) {
    throw new Error(`Asset ${assetId} already has an open issue (record #${open.id})`);
  }

  const stamp = nowIso();
  const result = await db.runAsync(
    `INSERT INTO issuances (
      asset_id, issued_at, location, job_number, project_name,
      issuer_name, receiver_name, issue_signature,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    assetId,
    input.issuedAt.trim(),
    location,
    input.jobNumber?.trim() || null,
    input.projectName?.trim() || null,
    issuerName,
    receiverName,
    input.issueSignature,
    stamp,
    stamp
  );

  await rememberIssuanceMemory({
    assetId,
    issuerName,
    receiverName,
    projectName: input.projectName,
  });

  return Number(result.lastInsertRowId);
}

export async function completeReturn(input: CompleteReturnInput): Promise<void> {
  if (!input.returnReceiverName.trim() || !input.returnSignature) {
    throw new Error('RECEIVED BY and ISSUED TO signature are required for return');
  }
  const db = await getDatabase();
  const existing = await db.getFirstAsync<IssuanceRecord>(
    `SELECT * FROM issuances WHERE id = ?`,
    input.issuanceId
  );
  if (!existing) throw new Error('Issuance not found');
  if (existing.returned_at) throw new Error('This issuance is already returned');

  await db.runAsync(
    `UPDATE issuances SET
      returned_at = ?,
      damaged = ?,
      comments = ?,
      return_receiver_name = ?,
      return_signature = ?,
      updated_at = ?
     WHERE id = ?`,
    input.returnedAt.trim(),
    input.damaged ? 1 : 0,
    input.comments?.trim() || null,
    input.returnReceiverName.trim(),
    input.returnSignature,
    nowIso(),
    input.issuanceId
  );

  // Return RECEIVED BY is staff — same memory kind as Issue RECEIVED BY (issuer).
  await rememberValue('issuer', input.returnReceiverName);
  await rememberValue('asset', existing.asset_id);
}

export async function getOpenIssueByAsset(assetId: string): Promise<IssuanceRecord | null> {
  const db = await getDatabase();
  return db.getFirstAsync<IssuanceRecord>(
    `SELECT * FROM issuances
     WHERE asset_id = ? AND returned_at IS NULL
     ORDER BY issued_at DESC, id DESC
     LIMIT 1`,
    assetId.trim()
  );
}

export async function listIssuances(filter: IssuanceFilter = {}): Promise<IssuanceRecord[]> {
  const db = await getDatabase();
  const where = buildWhere(filter);
  return db.getAllAsync<IssuanceRecord>(
    `SELECT * FROM issuances ${where.sql} ORDER BY issued_at DESC, id DESC`,
    ...where.params
  );
}

export async function listIssuancesByIds(ids: number[]): Promise<IssuanceRecord[]> {
  if (!ids.length) return [];
  const db = await getDatabase();
  const placeholders = ids.map(() => '?').join(',');
  return db.getAllAsync<IssuanceRecord>(
    `SELECT * FROM issuances WHERE id IN (${placeholders}) ORDER BY issued_at DESC, id DESC`,
    ...ids
  );
}

export async function searchAssetSuggestions(query: string): Promise<string[]> {
  const db = await getDatabase();
  const q = query.trim();
  const memory = await db.getAllAsync<{ value: string }>(
    `SELECT value FROM memory_items
     WHERE kind = 'asset' AND (? = '' OR value LIKE ? COLLATE NOCASE)
     ORDER BY value COLLATE NOCASE ASC LIMIT 25`,
    q,
    `%${q}%`
  );
  const open = await db.getAllAsync<{ asset_id: string }>(
    `SELECT DISTINCT asset_id FROM issuances
     WHERE returned_at IS NULL AND (? = '' OR asset_id LIKE ? COLLATE NOCASE)
     ORDER BY asset_id COLLATE NOCASE ASC LIMIT 25`,
    q,
    `%${q}%`
  );
  return Array.from(new Set([...open.map((r) => r.asset_id), ...memory.map((r) => r.value)]));
}
