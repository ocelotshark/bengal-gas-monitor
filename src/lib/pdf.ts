import type { Checkout } from '@/db/types';
import { fmtDate, fmtNumeric, today } from './dates';
import { signatureSvg } from './signature';

function esc(v: string | number | null | undefined): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function pdfHtml(rows: Checkout[]): string {
  const body = rows
    .map((r) => {
      const status = r.returned_on
        ? r.damaged
          ? '<span class="pill bad">Damaged</span>'
          : '<span class="pill ok">Returned</span>'
        : '<span class="pill out">Out</span>';
      return `<tr>
        <td class="asset">${esc(r.asset)}<div>${status}</div></td>
        <td>${esc(fmtNumeric(r.issued_on))}</td>
        <td>${esc(r.location)}${r.job_number || r.project ? `<div class="sub">${esc([r.job_number && `Job ${r.job_number}`, r.project].filter(Boolean).join(' · '))}</div>` : ''}</td>
        <td>${esc(r.issued_to)}<div class="sub">by ${esc(r.issued_by)}</div></td>
        <td class="sig">${signatureSvg(r.issue_signature, 34)}</td>
        <td>${esc(fmtNumeric(r.returned_on))}</td>
        <td>${r.returned_by ? `${esc(r.returned_by)}<div class="sub">to ${esc(r.received_by)}</div>` : ''}</td>
        <td class="sig">${signatureSvg(r.return_signature, 34)}</td>
        <td>${esc(r.comments)}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html><html><head><meta charset="utf-8"/>
  <style>
    @page { size: letter landscape; margin: 0.4in; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; color: #0A1A2F; margin: 0; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #F78429; padding-bottom: 8px; margin-bottom: 12px; }
    h1 { font-size: 20px; margin: 0; letter-spacing: 0.5px; font-style: italic; font-weight: 900; }
    h2 { font-size: 13px; margin: 2px 0 0; font-weight: 600; color: #44546A; }
    .meta { font-size: 10px; color: #44546A; text-align: right; }
    table { width: 100%; border-collapse: collapse; font-size: 9.5px; }
    th { background: #0A1A2F; color: #fff; text-align: left; padding: 6px 5px; font-weight: 600; }
    td { border-bottom: 1px solid #D5DDE8; padding: 5px; vertical-align: top; }
    tr { page-break-inside: avoid; }
    tr:nth-child(even) td { background: #F5F7FA; }
    .asset { font-weight: 800; font-size: 11px; }
    .sub { color: #5B6B80; font-size: 8.5px; margin-top: 1px; }
    .sig svg { display: block; }
    .pill { display: inline-block; font-size: 7.5px; font-weight: 700; padding: 1px 5px; border-radius: 6px; margin-top: 2px; }
    .ok { background: #DDF6EA; color: #11774A; } .bad { background: #FFE1E1; color: #B42323; } .out { background: #FFEBD9; color: #A84C00; }
    .empty { text-align: center; padding: 24px; color: #5B6B80; }
  </style></head><body>
  <header>
    <div><h1>BENGAL</h1><h2>4-Gas Monitor Issuance Log</h2></div>
    <div class="meta">Printed ${esc(fmtDate(today()))}<br/>${rows.length} record${rows.length === 1 ? '' : 's'}</div>
  </header>
  <table>
    <thead><tr>
      <th>Asset #</th><th>Issued</th><th>Location / Job</th><th>Issued To</th><th>Signature</th>
      <th>Returned</th><th>Returned By</th><th>Signature</th><th>Comments</th>
    </tr></thead>
    <tbody>${body || '<tr><td class="empty" colspan="9">No records</td></tr>'}</tbody>
  </table>
  </body></html>`;
}

