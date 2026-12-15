import { getDb, nowIso } from './db';
import { clean, touch } from './lists';
import { setPref } from './prefs';
import type { Checkout, CheckoutQuery } from './types';

export type IssueInput = {
  asset: string;
  issuedOn: string;
  location: string;
  jobNumber?: string;
  project?: string;
  issuedBy: string;
  issuedTo: string;
  signature: string;
};

export type ReturnInput = {
  id: number;
  returnedOn: string;
  returnedBy: string;
  receivedBy: string;
  damaged: boolean;
  comments?: string;
  signature: string;
};

export async function issueMonitor(input: IssueInput): Promise<number> {
  const asset = clean(input.asset);
  const location = clean(input.location);
  const issuedBy = clean(input.issuedBy);
  const issuedTo = clean(input.issuedTo);
  if (!asset || !location || !issuedBy || !issuedTo || !input.signature) {
    throw new Error('Some required fields are missing.');
  }
  const open = await findOpenByAsset(asset);
  if (open) {
    throw new Error(`Monitor ${asset} is already out with ${open.issued_to}. Return it first.`);
  }

  const db = await getDb();
  const stamp = nowIso();
  const result = await db.runAsync(
    `INSERT INTO checkouts (asset, issued_on, location, job_number, project,
       issued_by, issued_to, issue_signature, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    asset,
    input.issuedOn,
    location,
    clean(input.jobNumber) || null,
    clean(input.project) || null,
    issuedBy,
    issuedTo,
    input.signature,
    stamp,
    stamp
  );

  await Promise.all([
    touch('asset', asset),
    touch('location', location),
    touch('project', input.project),
    touch('staff', issuedBy),
    touch('worker', issuedTo),
    setPref('lastStaff', issuedBy),
  ]);
  return Number(result.lastInsertRowId);
}

export async function returnMonitor(input: ReturnInput): Promise<void> {
  const returnedBy = clean(input.returnedBy);
  const receivedBy = clean(input.receivedBy);
  if (!returnedBy || !receivedBy || !input.signature) {
    throw new Error('Some required fields are missing.');
  }
  const db = await getDb();
  const row = await getCheckout(input.id);
  if (!row) throw new Error('That record no longer exists.');
  if (row.returned_on) throw new Error(`Monitor ${row.asset} was already returned.`);
  if (input.returnedOn < row.issued_on) {
    throw new Error('Return date can’t be before the issue date.');
  }

  await db.runAsync(
    `UPDATE checkouts SET returned_on = ?, returned_by = ?, received_by = ?, damaged = ?,
       comments = ?, return_signature = ?, updated_at = ?
     WHERE id = ?`,
    input.returnedOn,
    returnedBy,
    receivedBy,
    input.damaged ? 1 : 0,
    clean(input.comments) || null,
    input.signature,
    nowIso(),
    input.id
  );

  await Promise.all([
    touch('staff', receivedBy),
    touch('worker', returnedBy),
    setPref('lastStaff', receivedBy),
  ]);
}

export async function getCheckout(id: number): Promise<Checkout | null> {
  const db = await getDb();
  return db.getFirstAsync<Checkout>('SELECT * FROM checkouts WHERE id = ?', id);
}

export async function findOpenByAsset(asset: string): Promise<Checkout | null> {
  const a = clean(asset);
  if (!a) return null;
  const db = await getDb();
  return db.getFirstAsync<Checkout>(
    'SELECT * FROM checkouts WHERE asset = ? AND returned_on IS NULL LIMIT 1',
    a
  );
}

export async function listOpen(): Promise<Checkout[]> {
  const db = await getDb();
  return db.getAllAsync<Checkout>(
    'SELECT * FROM checkouts WHERE returned_on IS NULL ORDER BY issued_on ASC, id ASC'
  );
}

export async function queryCheckouts(q: CheckoutQuery = {}): Promise<Checkout[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (q.status === 'out') where.push('returned_on IS NULL');
  if (q.status === 'returned') where.push('returned_on IS NOT NULL');
  if (q.damagedOnly) where.push('damaged = 1');
  if (q.from) {
    where.push('issued_on >= ?');
    params.push(q.from);
  }
  if (q.to) {
    where.push('issued_on <= ?');
    params.push(q.to);
  }
  const search = clean(q.search);
  if (search) {
    // Every word must match somewhere in the record.
    for (const word of search.split(' ')) {
      where.push(
        `(asset LIKE ? OR location LIKE ? OR IFNULL(job_number,'') LIKE ? OR IFNULL(project,'') LIKE ?
          OR issued_by LIKE ? OR issued_to LIKE ? OR IFNULL(returned_by,'') LIKE ?
          OR IFNULL(received_by,'') LIKE ? OR IFNULL(comments,'') LIKE ?)`
      );
      const like = `%${word}%`;
      params.push(like, like, like, like, like, like, like, like, like);
    }
  }

  const db = await getDb();
  return db.getAllAsync<Checkout>(
    `SELECT * FROM checkouts ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY COALESCE(returned_on, issued_on) DESC, id DESC`,
    ...params
  );
}

export async function deleteCheckout(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM checkouts WHERE id = ?', id);
}

export type Stats = { out: number; overdue: number; issuedToday: number; returnedToday: number };

export async function getStats(todayYmd: string, overdueBefore: string): Promise<Stats> {
  const db = await getDb();
  const row = await db.getFirstAsync<Stats>(
    `SELECT
       SUM(CASE WHEN returned_on IS NULL THEN 1 ELSE 0 END) AS out,
       SUM(CASE WHEN returned_on IS NULL AND issued_on <= ? THEN 1 ELSE 0 END) AS overdue,
       SUM(CASE WHEN issued_on = ? THEN 1 ELSE 0 END) AS issuedToday,
       SUM(CASE WHEN returned_on = ? THEN 1 ELSE 0 END) AS returnedToday
     FROM checkouts`,
    overdueBefore,
    todayYmd,
    todayYmd
  );
  return {
    out: row?.out ?? 0,
    overdue: row?.overdue ?? 0,
    issuedToday: row?.issuedToday ?? 0,
    returnedToday: row?.returnedToday ?? 0,
  };
}

/** Recent job numbers to suggest — there's no separate list for these. */
export async function recentJobNumbers(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ job_number: string }>(
    `SELECT job_number FROM checkouts WHERE job_number IS NOT NULL
     GROUP BY job_number ORDER BY MAX(id) DESC LIMIT 50`
  );
  return rows.map((r) => r.job_number);
}

/** Most recent job/project used at a location, to pre-fill. */
export async function lastJobForLocation(
  location: string
): Promise<{ job_number: string | null; project: string | null } | null> {
  const db = await getDb();
  return db.getFirstAsync(
    `SELECT job_number, project FROM checkouts WHERE location = ? COLLATE NOCASE
     ORDER BY id DESC LIMIT 1`,
    clean(location)
  );
}
