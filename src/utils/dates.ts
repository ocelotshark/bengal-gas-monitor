export function formatDisplayDate(value?: string | null): string {
  if (!value) return '—';
  const raw = value.slice(0, 10);
  const [y, m, d] = raw.split('-');
  if (!y || !m || !d) return value;
  return `${m}/${d}/${y}`;
}

export function isValidDateInput(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}
