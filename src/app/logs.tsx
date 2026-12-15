import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { FormField } from '@/components/FormField';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { listIssuances } from '@/db/issuances';
import type { IssuanceFilter, IssuanceRecord } from '@/db/types';
import { colors } from '@/theme/colors';
import { formatDisplayDate } from '@/utils/dates';
import { exportExcel, exportPdf } from '@/utils/export';

type Tab = 'issued' | 'returned';

export default function LogsScreen() {
  const [tab, setTab] = useState<Tab>('issued');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filter, setFilter] = useState<IssuanceFilter>({});
  const [records, setRecords] = useState<IssuanceRecord[]>([]);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const rows = await listIssuances({ ...filter, status: tab });
    setRecords(rows);
  }, [filter, tab]);

  useFocusEffect(
    useCallback(() => {
      load().catch((err) =>
        Alert.alert('Load failed', err instanceof Error ? err.message : 'Unknown error')
      );
    }, [load])
  );

  function toggleSelected(id: number) {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function selectedRecords(): IssuanceRecord[] {
    const ids = Object.entries(selected)
      .filter(([, on]) => on)
      .map(([id]) => Number(id));
    return records.filter((r) => ids.includes(r.id));
  }

  async function runExport(
    scope: 'all' | 'filtered' | 'selected',
    kind: 'excel' | 'pdf'
  ) {
    setBusy(true);
    try {
      let rows: IssuanceRecord[] = [];
      if (scope === 'selected') {
        rows = selectedRecords();
        if (!rows.length) throw new Error('Select at least one row');
      } else if (scope === 'filtered') {
        rows = await listIssuances({ ...filter, status: tab });
      } else {
        rows = await listIssuances({ status: tab === 'issued' ? 'issued' : 'returned' });
      }
      const stem = `bengal-gas-${tab}-${scope}-${Date.now()}`;
      if (kind === 'excel') await exportExcel(rows, stem);
      else await exportPdf(rows, stem);
    } catch (err) {
      Alert.alert('Export failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassBackground>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Logs" subtitle="Issued and returned monitors" />

        <View style={styles.tabs}>
          <Pressable
            onPress={() => setTab('issued')}
            style={[styles.tab, tab === 'issued' && styles.tabOn]}
          >
            <Text style={[styles.tabText, tab === 'issued' && styles.tabTextOn]}>Issued</Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('returned')}
            style={[styles.tab, tab === 'returned' && styles.tabOn]}
          >
            <Text style={[styles.tabText, tab === 'returned' && styles.tabTextOn]}>
              Returned
            </Text>
          </Pressable>
        </View>

        <GlassCard style={styles.filterCard}>
          <Pressable onPress={() => setFilterOpen((v) => !v)} style={styles.filterToggle}>
            <Text style={styles.filterTitle}>
              {filterOpen ? '▾' : '▸'} Filters
            </Text>
          </Pressable>
          {filterOpen ? (
            <View>
              <FormField
                label="ISSUED TO"
                value={filter.receiver ?? ''}
                onChangeText={(receiver) => setFilter((f) => ({ ...f, receiver }))}
              />
              <FormField
                label="RECEIVED BY"
                value={filter.issuer ?? ''}
                onChangeText={(issuer) => setFilter((f) => ({ ...f, issuer }))}
              />
              <FormField
                label="Location"
                value={filter.location ?? ''}
                onChangeText={(location) => setFilter((f) => ({ ...f, location }))}
              />
              <FormField
                label="Job #"
                value={filter.jobNumber ?? ''}
                onChangeText={(jobNumber) => setFilter((f) => ({ ...f, jobNumber }))}
              />
              <FormField
                label="Project"
                value={filter.project ?? ''}
                onChangeText={(project) => setFilter((f) => ({ ...f, project }))}
              />
              <FormField
                label="Date From"
                value={filter.dateFrom ?? ''}
                onChangeText={(dateFrom) => setFilter((f) => ({ ...f, dateFrom }))}
                placeholder="YYYY-MM-DD"
              />
              <FormField
                label="Date To"
                value={filter.dateTo ?? ''}
                onChangeText={(dateTo) => setFilter((f) => ({ ...f, dateTo }))}
                placeholder="YYYY-MM-DD"
              />
              <View style={styles.filterActions}>
                <PrimaryButton
                  label="Apply"
                  onPress={() => {
                    load().catch(() => undefined);
                  }}
                />
                <PrimaryButton
                  label="Clear"
                  variant="glass"
                  onPress={() => setFilter({})}
                />
              </View>
            </View>
          ) : null}
        </GlassCard>

        <GlassCard style={styles.exportCard}>
          <Text style={styles.exportTitle}>Export {busy ? '(working…)' : ''}</Text>
          <View style={styles.exportRow}>
            <PrimaryButton
              label="Excel · Filtered"
              variant="glass"
              onPress={() => runExport('filtered', 'excel')}
              style={styles.exportBtn}
            />
            <PrimaryButton
              label="PDF · Filtered"
              variant="glass"
              onPress={() => runExport('filtered', 'pdf')}
              style={styles.exportBtn}
            />
          </View>
          <View style={styles.exportRow}>
            <PrimaryButton
              label="Excel · Selected"
              onPress={() => runExport('selected', 'excel')}
              style={styles.exportBtn}
            />
            <PrimaryButton
              label="PDF · Selected"
              onPress={() => runExport('selected', 'pdf')}
              style={styles.exportBtn}
            />
          </View>
          <View style={styles.exportRow}>
            <PrimaryButton
              label="Excel · All in tab"
              variant="glass"
              onPress={() => runExport('all', 'excel')}
              style={styles.exportBtn}
            />
            <PrimaryButton
              label="PDF · All in tab"
              variant="glass"
              onPress={() => runExport('all', 'pdf')}
              style={styles.exportBtn}
            />
          </View>
        </GlassCard>

        <Text style={styles.count}>{records.length} record(s)</Text>
        {records.map((r) => {
          const on = !!selected[r.id];
          return (
            <Pressable
              key={r.id}
              onPress={() => toggleSelected(r.id)}
              style={[styles.row, on && styles.rowOn]}
            >
              <View style={[styles.check, on && styles.checkOn]}>
                <Text style={styles.checkText}>{on ? '✓' : ''}</Text>
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>
                  Asset {r.asset_id} · #{r.id}
                </Text>
                <Text style={styles.rowMeta}>
                  {formatDisplayDate(r.issued_at)} · {r.location}
                </Text>
                <Text style={styles.rowMeta}>
                  RECEIVED BY {r.issuer_name} → ISSUED TO {r.receiver_name}
                </Text>
                {r.returned_at ? (
                  <Text style={styles.rowMeta}>
                    Returned {formatDisplayDate(r.returned_at)} · Damage{' '}
                    {r.damaged ? 'Y' : 'N'}
                  </Text>
                ) : null}
                {(r.job_number || r.project_name) && (
                  <Text style={styles.rowMeta}>
                    Job {r.job_number || '—'} · {r.project_name || '—'}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 28,
    paddingVertical: 16,
    paddingBottom: 48,
  },
  tabs: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabOn: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  tabText: {
    color: colors.textMuted,
    fontWeight: '700',
    fontSize: 16,
  },
  tabTextOn: {
    color: colors.white,
  },
  filterCard: {
    marginBottom: 12,
  },
  filterToggle: {
    paddingVertical: 4,
  },
  filterTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  filterActions: {
    flexDirection: 'row',
    gap: 10,
  },
  exportCard: {
    marginBottom: 14,
    gap: 10,
  },
  exportTitle: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 4,
  },
  exportRow: {
    flexDirection: 'row',
    gap: 10,
  },
  exportBtn: {
    flex: 1,
  },
  count: {
    color: colors.textMuted,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    marginBottom: 10,
  },
  rowOn: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkText: {
    color: colors.white,
    fontWeight: '800',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: colors.white,
    fontWeight: '800',
    fontSize: 16,
  },
  rowMeta: {
    color: colors.textMuted,
    fontSize: 13,
  },
});
