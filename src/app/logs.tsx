import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { CheckoutRow } from '@/components/CheckoutRow';
import { Choice } from '@/components/Choice';
import { DateField } from '@/components/DateField';
import { useFeedback } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { queryCheckouts } from '@/db/checkouts';
import { getOverdueDays } from '@/db/prefs';
import type { Checkout, CheckoutStatus } from '@/db/types';
import { addDays, today } from '@/lib/dates';
import { exportExcel, exportPdf } from '@/lib/export';
import { colors, radius, TOUCH } from '@/theme';

type Range = 'all' | '7' | '30' | '90' | 'custom';
const RANGES: { value: Range; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom…' },
];

export default function LogsScreen() {
  const { toast } = useFeedback();
  const [status, setStatus] = useState<CheckoutStatus>('all');
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<Range>('all');
  const [from, setFrom] = useState(addDays(today(), -30));
  const [to, setTo] = useState(today());
  const [damagedOnly, setDamagedOnly] = useState(false);
  const [rows, setRows] = useState<Checkout[]>([]);
  const [counts, setCounts] = useState({ out: 0, returned: 0, all: 0 });
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [exportOpen, setExportOpen] = useState(false);
  const [busy, setBusy] = useState<'excel' | 'pdf' | null>(null);
  const [overdueDays, setOverdueDays] = useState(7);
  const [tick, setTick] = useState(0);

  const dates = useMemo(() => {
    if (range === 'all') return {};
    if (range === 'custom') return { from, to };
    return { from: addDays(today(), -Number(range)), to: today() };
  }, [range, from, to]);

  useFocusEffect(useCallback(() => setTick((n) => n + 1), []));

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const base = { search, ...dates, damagedOnly };
        const [list, all] = await Promise.all([queryCheckouts({ ...base, status }), queryCheckouts({ ...base, status: 'all' })]);
        const out = all.filter((r) => !r.returned_on).length;
        setRows(list);
        setCounts({ out, returned: all.length - out, all: all.length });
        setOverdueDays(await getOverdueDays());
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Could not load the log.', 'error');
      }
    }, 150);
    return () => clearTimeout(t);
  }, [status, search, dates, damagedOnly, tick, toast]);

  // Drop selections that are no longer visible.
  useEffect(() => {
    setSelected((prev) => {
      const visible = new Set(rows.map((r) => r.id));
      const next = new Set([...prev].filter((id) => visible.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [rows]);

  const exportRows = selecting && selected.size ? rows.filter((r) => selected.has(r.id)) : rows;

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runExport(kind: 'excel' | 'pdf') {
    setBusy(kind);
    try {
      if (kind === 'excel') await exportExcel(exportRows);
      else await exportPdf(exportRows);
      setExportOpen(false);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Export failed.', 'error');
    } finally {
      setBusy(null);
    }
  }

  const filtersActive = !!search.trim() || range !== 'all' || damagedOnly;

  const header = (
    <View style={styles.headerWrap}>
      <Choice
        value={status}
        onChange={(v) => setStatus(v)}
        options={[
          { value: 'all', label: 'All', count: counts.all },
          { value: 'out', label: 'Out', count: counts.out },
          { value: 'returned', label: 'Returned', count: counts.returned },
        ]}
      />
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Icon name="search" color={colors.textDim} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search asset, name, location, job, project…"
            placeholderTextColor={colors.textDim}
            style={styles.searchInput}
            autoCorrect={false}
            selectionColor={colors.accent}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={10}>
              <Icon name="close-circle" color={colors.textDim} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={styles.chips}>
        {RANGES.map((r) => (
          <Chip key={r.value} label={r.label} on={range === r.value} onPress={() => setRange(r.value)} />
        ))}
        <View style={styles.chipGap} />
        <Chip label="Damaged only" icon="warning" on={damagedOnly} tone="danger" onPress={() => setDamagedOnly((v) => !v)} />
      </View>
      {range === 'custom' ? (
        <View style={styles.custom}>
          <View style={styles.flex}>
            <DateField label="Issued from" value={from} onChange={setFrom} />
          </View>
          <View style={styles.flex}>
            <DateField label="Issued to" value={to} onChange={setTo} min={from} />
          </View>
        </View>
      ) : null}
      <View style={styles.toolbar}>
        <Text style={styles.count}>
          {selecting
            ? `${selected.size} selected`
            : `${rows.length} record${rows.length === 1 ? '' : 's'}${filtersActive ? ' match' : ''}`}
        </Text>
        <View style={styles.flex} />
        {selecting ? (
          <>
            <Button
              label={selected.size === rows.length && rows.length ? 'Select none' : 'Select all'}
              variant="ghost"
              onPress={() =>
                setSelected(selected.size === rows.length ? new Set() : new Set(rows.map((r) => r.id)))
              }
            />
            <Button label="Done" variant="ghost" onPress={() => { setSelecting(false); setSelected(new Set()); }} />
          </>
        ) : (
          <Button label="Select" icon="checkbox-outline" variant="ghost" onPress={() => setSelecting(true)} disabled={!rows.length} />
        )}
      </View>
    </View>
  );

  return (
    <Screen
      title="Log"
      subtitle="Every issue and return"
      scroll={false}
      right={
        <Button
          label={selecting && selected.size ? `Export ${selected.size}` : 'Export'}
          icon="share-outline"
          onPress={() => setExportOpen(true)}
          disabled={!exportRows.length}
        />
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(r) => String(r.id)}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <CheckoutRow
            item={item}
            overdueDays={overdueDays}
            selecting={selecting}
            selected={selected.has(item.id)}
            onPress={() => (selecting ? toggle(item.id) : router.push(`/record/${item.id}`))}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name={filtersActive ? 'search' : 'document-text-outline'} size={40} color={colors.textDim} />
            <Text style={styles.emptyTitle}>{filtersActive ? 'Nothing matches' : 'No records yet'}</Text>
            <Text style={styles.emptyText}>
              {filtersActive ? 'Try a different search or date range.' : 'Issued and returned monitors will be listed here.'}
            </Text>
          </View>
        }
      />

      <Modal visible={exportOpen} transparent animationType="fade" onRequestClose={() => setExportOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => !busy && setExportOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>Export {exportRows.length} record{exportRows.length === 1 ? '' : 's'}</Text>
            <Text style={styles.sheetText}>
              {selecting && selected.size
                ? 'Only the records you selected.'
                : filtersActive || status !== 'all'
                  ? 'Everything currently shown with your filters.'
                  : 'The entire log.'}{' '}
              You can email it, save it to Drive, or send it to a printer.
            </Text>
            <ExportOption
              icon="grid-outline"
              title="Excel spreadsheet"
              text="One row per monitor — easy to sort and filter."
              loading={busy === 'excel'}
              disabled={!!busy}
              onPress={() => runExport('excel')}
            />
            <ExportOption
              icon="document-text-outline"
              title="PDF report"
              text="Printable log with signatures."
              loading={busy === 'pdf'}
              disabled={!!busy}
              onPress={() => runExport('pdf')}
            />
            <Button label="Cancel" variant="secondary" onPress={() => setExportOpen(false)} disabled={!!busy} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function Chip({
  label,
  on,
  onPress,
  icon,
  tone = 'accent',
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  icon?: 'warning';
  tone?: 'accent' | 'danger';
}) {
  const fg = tone === 'danger' ? colors.danger : colors.accent;
  const bg = tone === 'danger' ? colors.dangerSoft : colors.accentSoft;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, on && { backgroundColor: bg, borderColor: fg }, pressed && styles.chipPressed]}
    >
      {icon ? <Icon name={icon} size={16} color={on ? fg : colors.textMuted} /> : null}
      <Text style={[styles.chipText, on && { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

function ExportOption({
  icon,
  title,
  text,
  onPress,
  loading,
  disabled,
}: {
  icon: 'grid-outline' | 'document-text-outline';
  title: string;
  text: string;
  onPress: () => void;
  loading: boolean;
  disabled: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.option, pressed && styles.optionPressed, disabled && !loading && { opacity: 0.5 }]}
    >
      <View style={styles.optionIcon}>
        <Icon name={icon} size={28} color={colors.accent} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.optionTitle}>{loading ? 'Preparing…' : title}</Text>
        <Text style={styles.optionText}>{text}</Text>
      </View>
      <Icon name="chevron-forward" color={colors.textDim} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingBottom: 40 },
  headerWrap: { gap: 14, marginBottom: 12 },
  searchRow: { flexDirection: 'row', gap: 12 },
  search: {
    flex: 1,
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    backgroundColor: colors.bgDeep,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 18, paddingVertical: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chipGap: { flex: 1, minWidth: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  chipPressed: { backgroundColor: colors.surfacePressed },
  chipText: { color: colors.textMuted, fontSize: 15, fontWeight: '700' },
  custom: { flexDirection: 'row', gap: 12 },
  toolbar: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  count: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 60 },
  emptyTitle: { color: colors.text, fontSize: 19, fontWeight: '700' },
  emptyText: { color: colors.textMuted, fontSize: 15 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 24,
    gap: 14,
  },
  sheetTitle: { color: colors.text, fontSize: 22, fontWeight: '800' },
  sheetText: { color: colors.textMuted, fontSize: 16, lineHeight: 22, marginBottom: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionPressed: { backgroundColor: colors.surfacePressed },
  optionIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  optionText: { color: colors.textMuted, fontSize: 14 },
});
