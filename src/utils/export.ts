import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import * as XLSX from 'xlsx';
import type { IssuanceRecord } from '@/db/types';
import { formatDisplayDate } from './dates';

function rowsFromRecords(records: IssuanceRecord[]) {
  return records.map((r) => ({
    'Record #': r.id,
    'Asset ID #': r.asset_id,
    Site: r.location,
    'Job #': r.job_number ?? '',
    Project: r.project_name ?? '',
    'Date Issued': formatDisplayDate(r.issued_at),
    'Issued By': r.issuer_name,
    'Received By (Issue)': r.receiver_name,
    'Date Returned': formatDisplayDate(r.returned_at),
    Damage: r.returned_at == null ? '' : r.damaged ? 'Y' : 'N',
    Comments: r.comments ?? '',
    'Received By (Return)': r.return_receiver_name ?? '',
    Status: r.returned_at ? 'Returned' : 'Issued',
  }));
}

export async function exportExcel(records: IssuanceRecord[], fileStem: string): Promise<void> {
  const sheet = XLSX.utils.json_to_sheet(rowsFromRecords(records));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Issuance Log');
  const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as number[];
  const file = new File(Paths.cache, `${fileStem}.xlsx`);
  if (file.exists) {
    file.delete();
  }
  file.create();
  await file.write(Uint8Array.from(bytes));
  await shareFile(file.uri, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

export async function exportPdf(records: IssuanceRecord[], fileStem: string): Promise<void> {
  const rows = rowsFromRecords(records)
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(String(r['Record #']))}</td>
        <td>${escapeHtml(String(r['Asset ID #']))}</td>
        <td>${escapeHtml(String(r.Site))}</td>
        <td>${escapeHtml(String(r['Job #']))}</td>
        <td>${escapeHtml(String(r.Project))}</td>
        <td>${escapeHtml(String(r['Date Issued']))}</td>
        <td>${escapeHtml(String(r['Issued By']))}</td>
        <td>${escapeHtml(String(r['Received By (Issue)']))}</td>
        <td>${escapeHtml(String(r['Date Returned']))}</td>
        <td>${escapeHtml(String(r.Damage))}</td>
        <td>${escapeHtml(String(r.Comments))}</td>
        <td>${escapeHtml(String(r.Status))}</td>
      </tr>`
    )
    .join('');

  const html = `
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #10233A; padding: 16px; }
        h1 { color: #F78429; font-size: 20px; margin: 0 0 4px; }
        .sub { color: #556; margin-bottom: 16px; font-size: 12px; }
        table { width: 100%; border-collapse: collapse; font-size: 10px; }
        th, td { border: 1px solid #CCD6E0; padding: 6px; text-align: left; vertical-align: top; }
        th { background: #123047; color: #fff; }
        tr:nth-child(even) td { background: #F7FAFC; }
      </style>
    </head>
    <body>
      <h1>Bengal Crane &amp; Rigging</h1>
      <div class="sub">4Gas Monitor Issuance Log — ${escapeHtml(fileStem)}</div>
      <table>
        <thead>
          <tr>
            <th>#</th><th>Asset</th><th>Site</th><th>Job</th><th>Project</th>
            <th>Issued</th><th>Issuer</th><th>Receiver</th><th>Returned</th>
            <th>Dmg</th><th>Comments</th><th>Status</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="12">No records</td></tr>'}</tbody>
      </table>
    </body>
  </html>`;

  const result = await Print.printToFileAsync({ html });
  const printed = new File(result.uri);
  const dest = new File(Paths.cache, `${fileStem}.pdf`);
  if (dest.exists) {
    dest.delete();
  }
  await printed.copy(dest);
  await shareFile(dest.uri, 'application/pdf');
}

async function shareFile(uri: string, mimeType: string) {
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Sharing is not available on this device');
  }
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: 'Export issuance log' });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
