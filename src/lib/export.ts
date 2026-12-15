import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import * as XLSX from 'xlsx';
import type { Checkout } from '@/db/types';
import { fmtNumeric, today } from './dates';
import { pdfHtml } from './pdf';

const COLUMNS: { header: string; width: number; get: (r: Checkout) => string | number }[] = [
  { header: 'Asset #', width: 10, get: (r) => r.asset },
  { header: 'Date Issued', width: 12, get: (r) => fmtNumeric(r.issued_on) },
  { header: 'Location', width: 22, get: (r) => r.location },
  { header: 'Job #', width: 10, get: (r) => r.job_number ?? '' },
  { header: 'Project', width: 22, get: (r) => r.project ?? '' },
  { header: 'Issued By', width: 18, get: (r) => r.issued_by },
  { header: 'Issued To', width: 18, get: (r) => r.issued_to },
  { header: 'Date Returned', width: 13, get: (r) => fmtNumeric(r.returned_on) },
  { header: 'Returned By', width: 18, get: (r) => r.returned_by ?? '' },
  { header: 'Received By', width: 18, get: (r) => r.received_by ?? '' },
  {
    header: 'Damaged',
    width: 9,
    get: (r) => (r.returned_on == null ? '' : r.damaged ? 'Yes' : 'No'),
  },
  { header: 'Comments', width: 32, get: (r) => r.comments ?? '' },
  { header: 'Status', width: 10, get: (r) => (r.returned_on ? 'Returned' : 'Out') },
];

function fileName(ext: string) {
  return `Gas Monitor Log ${today()}.${ext}`;
}

export async function exportExcel(rows: Checkout[]): Promise<void> {
  const data = [COLUMNS.map((c) => c.header), ...rows.map((r) => COLUMNS.map((c) => c.get(r)))];
  const sheet = XLSX.utils.aoa_to_sheet(data);
  sheet['!cols'] = COLUMNS.map((c) => ({ wch: c.width }));
  sheet['!autofilter'] = { ref: `A1:${XLSX.utils.encode_col(COLUMNS.length - 1)}${rows.length + 1}` };
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Issuance Log');

  if (Platform.OS === 'web') {
    XLSX.writeFile(book, fileName('xlsx'));
    return;
  }
  const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const file = new File(Paths.cache, fileName('xlsx'));
  if (file.exists) file.delete();
  file.create();
  file.write(new Uint8Array(bytes));
  await share(file.uri, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

export async function exportPdf(rows: Checkout[]): Promise<void> {
  const html = pdfHtml(rows);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: 792, height: 612 });
  const dest = new File(Paths.cache, fileName('pdf'));
  if (dest.exists) dest.delete();
  new File(uri).move(dest);
  await share(dest.uri, 'application/pdf');
}

async function share(uri: string, mimeType: string) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing isn’t available on this device.');
  }
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: 'Send or save the log' });
}
