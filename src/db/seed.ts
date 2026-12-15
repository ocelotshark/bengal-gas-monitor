import type { SQLiteDatabase } from 'expo-sqlite';
import { addDays, today } from '@/lib/dates';
import { encodeSignature } from '@/lib/signature';

/** Made-up records so the browser preview has something to show. Web only. */

function fakeSignature(seed: number): string {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const strokes = [0, 1, 2].map((k) => {
    const x0 = 60 + k * 150 + rnd() * 30;
    return Array.from({ length: 16 }, (_, i) => ({
      x: x0 + i * (7 + rnd() * 4),
      y: 95 + Math.sin(i / (1.4 + rnd())) * (22 + rnd() * 18) - k * 4,
    }));
  });
  return encodeSignature({ width: 560, height: 200, strokes });
}

type Row = {
  asset: string;
  daysAgo: number;
  back?: number; // days after issue it came back
  location: string;
  job?: string;
  project?: string;
  by: string;
  to: string;
  recv?: string;
  damaged?: boolean;
  comments?: string;
};

const ROWS: Row[] = [
  { asset: '1013', daysAgo: 13, back: 2, location: 'Pasadena Plant', job: 'J-2270', by: 'Dana Whitfield', to: 'Ana Lopez', recv: 'Chris Park' },
  { asset: '1042', daysAgo: 11, back: 4, location: 'Refinery North Gate', job: 'J-2291', project: 'Unit 4 Turnaround', by: 'Dana Whitfield', to: 'Marcus Reyes', recv: 'Dana Whitfield', damaged: true, comments: 'Cracked display; LEL reads high. Sent for repair.' },
  { asset: '1077', daysAgo: 9, location: 'Bayport Yard', by: 'Chris Park', to: 'Tommy Nguyen' },
  { asset: '1008', daysAgo: 6, back: 1, location: 'Deer Park Terminal', job: 'J-2302', project: 'Tank 12 Lift', by: 'Chris Park', to: 'Jake Holloway', recv: 'Chris Park' },
  { asset: '1013', daysAgo: 5, back: 3, location: 'Refinery North Gate', job: 'J-2291', project: 'Unit 4 Turnaround', by: 'Dana Whitfield', to: 'Ana Lopez', recv: 'Dana Whitfield', comments: 'Bump tested on return, OK.' },
  { asset: '1101', daysAgo: 2, location: 'Refinery North Gate', job: 'J-2291', project: 'Unit 4 Turnaround', by: 'Dana Whitfield', to: 'Marcus Reyes' },
  { asset: '1008', daysAgo: 1, back: 1, location: 'Bayport Yard', by: 'Chris Park', to: 'Luis Ortega', recv: 'Chris Park' },
  { asset: '1056', daysAgo: 0, location: 'Deer Park Terminal', job: 'J-2302', project: 'Tank 12 Lift', by: 'Dana Whitfield', to: 'Jake Holloway' },
];

export async function seedPreview(db: SQLiteDatabase) {
  const t = today();
  const stamp = new Date().toISOString();
  const counts = new Map<string, number>();
  const bump = (kind: string, v?: string) => {
    if (!v) return;
    const k = `${kind}\u0000${v}`;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  };

  let n = 0;
  for (const r of ROWS) {
    n++;
    const issued = addDays(t, -r.daysAgo);
    const returned = r.back != null ? addDays(issued, r.back) : null;
    await db.runAsync(
      `INSERT INTO checkouts (asset, issued_on, location, job_number, project, issued_by, issued_to, issue_signature,
         returned_on, returned_by, received_by, damaged, comments, return_signature, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      r.asset, issued, r.location, r.job ?? null, r.project ?? null, r.by, r.to, fakeSignature(n * 7),
      returned, returned ? r.to : null, returned ? r.recv ?? r.by : null,
      returned ? (r.damaged ? 1 : 0) : null, r.comments ?? null, returned ? fakeSignature(n * 13) : null,
      stamp, stamp
    );
    bump('asset', r.asset);
    bump('location', r.location);
    bump('project', r.project);
    bump('staff', r.by);
    bump('worker', r.to);
    if (returned) bump('staff', r.recv ?? r.by);
  }
  for (const [k, c] of counts) {
    const [kind, value] = k.split('\u0000');
    await db.runAsync(
      'INSERT INTO list_items (kind, value, use_count, last_used_at) VALUES (?, ?, ?, ?)',
      kind, value, c, stamp
    );
  }
  for (const a of ['1021', '1033', '1089']) {
    await db.runAsync('INSERT INTO list_items (kind, value) VALUES (?, ?)', 'asset', a);
  }
  await db.runAsync("INSERT INTO prefs (key, value) VALUES ('lastStaff', 'Dana Whitfield')");
}
