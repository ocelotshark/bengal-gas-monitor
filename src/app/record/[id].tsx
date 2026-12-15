import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { StatusPill } from '@/components/CheckoutRow';
import { useFeedback } from '@/components/Feedback';
import { goBack, Screen } from '@/components/Screen';
import { SignatureView } from '@/components/SignatureView';
import { deleteCheckout, getCheckout } from '@/db/checkouts';
import { getOverdueDays } from '@/db/prefs';
import type { Checkout } from '@/db/types';
import { daysBetween, fmtDate, today } from '@/lib/dates';
import { exportPdf } from '@/lib/export';
import { colors, radius } from '@/theme';

export default function RecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const { confirm, toast } = useFeedback();
  const [rec, setRec] = useState<Checkout | null | undefined>(undefined);
  const [overdueDays, setOverdueDays] = useState(7);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getCheckout(Number(id)), getOverdueDays()])
        .then(([r, d]) => {
          setRec(r);
          setOverdueDays(d);
        })
        .catch(() => setRec(null));
    }, [id])
  );

  if (rec === undefined) return <Screen title="Record">{null}</Screen>;
  if (rec === null) {
    return (
      <Screen title="Record">
        <Text style={styles.missing}>This record no longer exists.</Text>
      </Screen>
    );
  }

  const out = !rec.returned_on;
  const days = daysBetween(rec.issued_on, rec.returned_on ?? today());

  async function onDelete() {
    if (!rec) return;
    const ok = await confirm({
      title: `Delete this record?`,
      message: `Monitor ${rec.asset}, issued to ${rec.issued_to} on ${fmtDate(rec.issued_on)}. This permanently removes it from the log, including signatures. Only do this for mistakes.`,
      confirm: 'Delete record',
      destructive: true,
      icon: 'trash-outline',
    });
    if (!ok) return;
    await deleteCheckout(rec.id);
    toast('Record deleted', 'info');
    goBack();
  }

  const issue = (
    <Card title="Issued" icon="arrow-up-circle-outline">
      <Row label="Date" value={fmtDate(rec.issued_on)} />
      <Row label="Location" value={rec.location} />
      <Row label="Job #" value={rec.job_number} />
      <Row label="Project" value={rec.project} />
      <Row label="Issued by" value={rec.issued_by} />
      <Row label="Issued to" value={rec.issued_to} strong />
      <Text style={styles.sigLabel}>Signature — {rec.issued_to}</Text>
      <SignatureView value={rec.issue_signature} />
    </Card>
  );

  const ret = out ? (
    <Card title="Not returned yet" icon="time-outline">
      <Text style={styles.outText}>
        Out for {days === 0 ? 'less than a day' : `${days} day${days === 1 ? '' : 's'}`}.
      </Text>
      <Button
        label="Return this monitor"
        icon="arrow-down-circle"
        onPress={() => router.push({ pathname: '/return', params: { asset: rec.asset } })}
      />
    </Card>
  ) : (
    <Card title="Returned" icon="arrow-down-circle-outline">
      <Row label="Date" value={fmtDate(rec.returned_on)} />
      <Row label="Returned by" value={rec.returned_by} strong />
      <Row label="Received by" value={rec.received_by} />
      <Row label="Damaged" value={rec.damaged ? 'Yes' : 'No'} tone={rec.damaged ? colors.danger : colors.success} />
      <Row label="Comments" value={rec.comments} />
      <Text style={styles.sigLabel}>Signature — {rec.returned_by}</Text>
      <SignatureView value={rec.return_signature} />
    </Card>
  );

  return (
    <Screen
      title={`Monitor ${rec.asset}`}
      subtitle={
        out
          ? `Out with ${rec.issued_to}`
          : `${fmtDate(rec.issued_on)} → ${fmtDate(rec.returned_on)} · ${days === 0 ? 'returned same day' : `out ${days} day${days === 1 ? '' : 's'}`}`
      }
      right={
        <View style={styles.headRight}>
          <StatusPill item={rec} overdueDays={overdueDays} />
          <Button label="PDF" icon="share-outline" variant="secondary" onPress={() => exportPdf([rec]).catch((e) => toast(String(e?.message ?? e), 'error'))} />
        </View>
      }
    >
      <View style={wide ? styles.cols : styles.col}>
        <View style={styles.col}>{issue}</View>
        <View style={styles.col}>{ret}</View>
      </View>
      <View style={styles.danger}>
        <Button label="Delete record" icon="trash-outline" variant="danger" onPress={onDelete} style={styles.deleteBtn} />
      </View>
    </Screen>
  );
}

function Row({ label, value, strong, tone }: { label: string; value: string | null; strong?: boolean; tone?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.rowStrong, tone ? { color: tone } : null, !value && styles.rowEmpty]}>
        {value || '—'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cols: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  col: { flex: 1, gap: 20 },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', gap: 16, paddingVertical: 2 },
  rowLabel: { width: 120, color: colors.textMuted, fontSize: 16 },
  rowValue: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600' },
  rowStrong: { fontSize: 18, fontWeight: '800' },
  rowEmpty: { color: colors.textDim, fontWeight: '400' },
  sigLabel: { color: colors.textMuted, fontSize: 14, fontWeight: '700', marginTop: 4 },
  outText: { color: colors.textMuted, fontSize: 16 },
  missing: { color: colors.textMuted, fontSize: 17, textAlign: 'center', marginTop: 40 },
  danger: { alignItems: 'center', marginTop: 28, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.border, borderRadius: radius.sm },
  deleteBtn: { minWidth: 220 },
});
