import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { AssetField } from '@/components/AssetField';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CheckoutRow } from '@/components/CheckoutRow';
import { Choice } from '@/components/Choice';
import { Combo } from '@/components/Combo';
import { DateField } from '@/components/DateField';
import { useFeedback } from '@/components/Feedback';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { goBack, Screen } from '@/components/Screen';
import { SignaturePad } from '@/components/SignaturePad';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { findOpenByAsset, listOpen, returnMonitor } from '@/db/checkouts';
import { getListValues } from '@/db/lists';
import { getOverdueDays, getPref } from '@/db/prefs';
import type { Checkout } from '@/db/types';
import { fmtAge, fmtDate, today } from '@/lib/dates';
import { colors, radius } from '@/theme';

type Errors = Partial<Record<'asset' | 'damaged' | 'comments' | 'returnedBy' | 'receivedBy' | 'signature', string>>;

export default function ReturnScreen() {
  const params = useLocalSearchParams<{ asset?: string }>();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const { toast } = useFeedback();

  const [asset, setAsset] = useState(params.asset ?? '');
  const [record, setRecord] = useState<Checkout | null>(null);
  const [notOut, setNotOut] = useState(false);
  const [open, setOpen] = useState<Checkout[]>([]);
  const [overdueDays, setOverdueDays] = useState(7);

  const [returnedOn, setReturnedOn] = useState(today());
  const [damaged, setDamaged] = useState<'yes' | 'no' | null>(null);
  const [comments, setComments] = useState('');
  const [returnedBy, setReturnedBy] = useState('');
  const [receivedBy, setReceivedBy] = useState('');
  const [signature, setSignature] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [lists, setLists] = useState({ staff: [] as string[], worker: [] as string[] });

  useEffect(() => {
    (async () => {
      const [o, s, w, last, days] = await Promise.all([
        listOpen(),
        getListValues('staff'),
        getListValues('worker'),
        getPref('lastStaff'),
        getOverdueDays(),
      ]);
      setOpen(o);
      setLists({ staff: s, worker: w });
      setOverdueDays(days);
      if (last) setReceivedBy((v) => v || last);
    })().catch(() => undefined);
  }, []);

  const select = useCallback((c: Checkout | null) => {
    setRecord(c);
    setErrors({});
    if (c) {
      setAsset(c.asset);
      setNotOut(false);
      setReturnedBy(c.issued_to);
      if (returnedOn < c.issued_on) setReturnedOn(today());
    }
  }, [returnedOn]);

  const lookup = useCallback(
    async (value: string) => {
      const v = value.trim();
      if (!v) return;
      const found = await findOpenByAsset(v);
      if (found) select(found);
      else {
        setRecord(null);
        setNotOut(true);
      }
    },
    [select]
  );

  // Arrived from the home screen with an asset already chosen.
  useEffect(() => {
    if (params.asset) lookup(params.asset).catch(() => undefined);
  }, [params.asset, lookup]);

  // Typing: look up once the number matches something that's out.
  useEffect(() => {
    if (record && record.asset.toLowerCase() === asset.trim().toLowerCase()) return;
    setNotOut(false);
    if (record) setRecord(null);
    const v = asset.trim();
    if (!v) return;
    const exact = open.find((o) => o.asset.toLowerCase() === v.toLowerCase());
    if (exact) select(exact);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset, open]);

  const dirty = !!(record && (damaged || comments || signature));
  const leave = useLeaveGuard(dirty && !saving);

  function clearError(k: keyof Errors) {
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  }

  async function onSave() {
    if (!record) {
      setErrors({ asset: 'Pick the monitor being returned.' });
      return;
    }
    const e: Errors = {};
    if (!damaged) e.damaged = 'Is the monitor damaged? Choose Yes or No.';
    if (damaged === 'yes' && !comments.trim()) e.comments = 'Describe the damage.';
    if (!returnedBy.trim()) e.returnedBy = 'Who is bringing it back?';
    if (!signature) e.signature = 'The person returning the monitor needs to sign.';
    if (!receivedBy.trim()) e.receivedBy = 'Who is checking it in?';
    setErrors(e);
    if (Object.keys(e).length) {
      toast('Check the highlighted fields.', 'error');
      return;
    }
    setSaving(true);
    try {
      await returnMonitor({
        id: record.id,
        returnedOn,
        returnedBy,
        receivedBy,
        damaged: damaged === 'yes',
        comments,
        signature,
      });
      toast(
        damaged === 'yes'
          ? `Monitor ${record.asset} returned — marked damaged`
          : `Monitor ${record.asset} returned`,
        damaged === 'yes' ? 'info' : 'success'
      );
      leave(goBack);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const findCard = (
    <Card title="Which monitor?" icon="hardware-chip-outline">
      <AssetField
        value={asset}
        onChange={setAsset}
        onCommit={(v) => lookup(v).catch(() => undefined)}
        options={open.map((o) => o.asset)}
        error={errors.asset}
      />
      {notOut ? (
        <View style={[styles.banner, styles.bannerWarn]}>
          <Icon name="help-circle" color={colors.warning} />
          <Text style={[styles.bannerText, styles.flex]}>Monitor {asset.trim()} isn’t checked out right now.</Text>
          <Button
            label="Issue it"
            variant="secondary"
            onPress={() => {
              leave(() => router.replace('/issue'));
            }}
          />
        </View>
      ) : null}
      {record ? (
        <View style={styles.summary}>
          <View style={styles.summaryHead}>
            <Icon name="person-circle" size={36} color={colors.accent} />
            <View style={styles.flex}>
              <Text style={styles.summaryName}>{record.issued_to}</Text>
              <Text style={styles.summaryMeta}>
                Out {fmtAge(record.issued_on).toLowerCase()} · since {fmtDate(record.issued_on)}
              </Text>
            </View>
            <Button label="Change" variant="ghost" onPress={() => { setAsset(''); select(null); }} />
          </View>
          <Detail label="Location" value={record.location} />
          {record.job_number ? <Detail label="Job #" value={record.job_number} /> : null}
          {record.project ? <Detail label="Project" value={record.project} /> : null}
          <Detail label="Issued by" value={record.issued_by} />
        </View>
      ) : open.length ? (
        <View style={styles.pickList}>
          <Text style={styles.pickLabel}>Or tap one that’s out:</Text>
          {open.map((c) => (
            <CheckoutRow key={c.id} item={c} compact overdueDays={overdueDays} onPress={() => select(c)} />
          ))}
        </View>
      ) : (
        <Text style={styles.pickLabel}>No monitors are checked out right now.</Text>
      )}
    </Card>
  );

  const conditionCard = record ? (
    <Card title="Condition" icon="shield-checkmark-outline">
      <DateField label="Date returned" value={returnedOn} onChange={setReturnedOn} min={record.issued_on} />
      <Choice
        label="Damaged?"
        value={damaged}
        onChange={(v) => {
          setDamaged(v);
          clearError('damaged');
          clearError('comments');
        }}
        error={errors.damaged}
        options={[
          { value: 'no', label: 'No damage', icon: 'checkmark-circle', tone: 'success' },
          { value: 'yes', label: 'Damaged', icon: 'warning', tone: 'danger' },
        ]}
      />
      <Field
        label={damaged === 'yes' ? 'What’s damaged?' : 'Comments'}
        optional={damaged !== 'yes'}
        value={comments}
        onChangeText={(v) => {
          setComments(v);
          clearError('comments');
        }}
        placeholder={damaged === 'yes' ? 'e.g. cracked screen, sensor fault, won’t power on' : 'Anything worth noting'}
        multiline
        error={errors.comments}
      />
    </Card>
  ) : null;

  const signCard = record ? (
    <Card title="Sign in" icon="person-outline">
      <Combo
        label="Returned by"
        value={returnedBy}
        onChangeText={(v) => {
          setReturnedBy(v);
          clearError('returnedBy');
        }}
        options={lists.worker}
        hint={returnedBy.trim() && returnedBy.trim() !== record.issued_to ? `Not the person it was issued to (${record.issued_to})` : undefined}
        error={errors.returnedBy}
        autoCapitalize="words"
      />
      <SignaturePad
        label="Signature of person returning the monitor"
        signer={returnedBy.trim().split(' ')[0] || undefined}
        value={signature}
        onChange={(v) => {
          setSignature(v);
          clearError('signature');
        }}
        error={errors.signature}
      />
      <Combo
        label="Received by"
        value={receivedBy}
        onChangeText={(v) => {
          setReceivedBy(v);
          clearError('receivedBy');
        }}
        options={lists.staff}
        placeholder="Your name"
        hint="Staff member checking it in"
        error={errors.receivedBy}
        autoCapitalize="words"
      />
    </Card>
  ) : null;

  return (
    <Screen
      title="Return a monitor"
      subtitle="Check a 4-gas monitor back in"
      footer={
        <View style={styles.footer}>
          <Button label="Cancel" variant="secondary" onPress={goBack} style={styles.cancel} />
          <Button
            label="Return monitor"
            icon="checkmark-circle"
            size="lg"
            onPress={onSave}
            loading={saving}
            disabled={!record}
            style={styles.flex}
          />
        </View>
      }
    >
      {wide ? (
        <View style={styles.cols}>
          <View style={styles.col}>
            {findCard}
            {conditionCard}
          </View>
          <View style={styles.col}>
            {signCard ?? (
              <View style={styles.placeholder}>
                <Icon name="scan-outline" size={48} color={colors.textDim} />
                <Text style={styles.placeholderTitle}>Scan or pick a monitor</Text>
                <Text style={styles.placeholderText}>Tap the monitor’s NFC tag to the tablet, type its number, or pick it from the list.</Text>
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.col}>
          {findCard}
          {conditionCard}
          {signCard}
        </View>
      )}
    </Screen>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cols: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  col: { flex: 1, gap: 20 },
  footer: { flexDirection: 'row', gap: 12, maxWidth: 1232, width: '100%', alignSelf: 'center' },
  cancel: { minWidth: 140 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, borderWidth: 1 },
  bannerWarn: { backgroundColor: colors.warningSoft, borderColor: 'rgba(255,193,69,0.4)' },
  bannerText: { color: colors.text, fontSize: 16 },
  summary: {
    gap: 8,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentLine,
  },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  summaryName: { color: colors.text, fontSize: 20, fontWeight: '800' },
  summaryMeta: { color: colors.textMuted, fontSize: 14 },
  detail: { flexDirection: 'row', gap: 12 },
  detailLabel: { color: colors.textMuted, fontSize: 15, width: 90 },
  detailValue: { color: colors.text, fontSize: 15, fontWeight: '600', flex: 1 },
  pickList: { gap: 8 },
  pickLabel: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 40,
    minHeight: 360,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  placeholderTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  placeholderText: { color: colors.textMuted, fontSize: 16, textAlign: 'center', maxWidth: 360 },
});
