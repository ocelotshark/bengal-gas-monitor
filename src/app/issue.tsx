import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { AssetField } from '@/components/AssetField';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Combo } from '@/components/Combo';
import { DateField } from '@/components/DateField';
import { useFeedback } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { goBack, Screen } from '@/components/Screen';
import { SignaturePad } from '@/components/SignaturePad';
import { useLeaveGuard } from '@/components/useLeaveGuard';
import { findOpenByAsset, issueMonitor, lastJobForLocation, recentJobNumbers } from '@/db/checkouts';
import { getListValues } from '@/db/lists';
import { getPref } from '@/db/prefs';
import type { Checkout } from '@/db/types';
import { fmtDate, today } from '@/lib/dates';
import { colors, radius } from '@/theme';

type Errors = Partial<Record<'asset' | 'location' | 'issuedBy' | 'issuedTo' | 'signature', string>>;

export default function IssueScreen() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const { toast } = useFeedback();

  const [asset, setAsset] = useState('');
  const [issuedOn, setIssuedOn] = useState(today());
  const [location, setLocation] = useState('');
  const [jobNumber, setJobNumber] = useState('');
  const [project, setProject] = useState('');
  const [issuedBy, setIssuedBy] = useState('');
  const [issuedTo, setIssuedTo] = useState('');
  const [signature, setSignature] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [alreadyOut, setAlreadyOut] = useState<Checkout | null>(null);

  const [lists, setLists] = useState({ asset: [] as string[], location: [] as string[], project: [] as string[], staff: [] as string[], worker: [] as string[], jobs: [] as string[] });

  useEffect(() => {
    (async () => {
      const [a, l, p, s, w, j, last] = await Promise.all([
        getListValues('asset'),
        getListValues('location'),
        getListValues('project'),
        getListValues('staff'),
        getListValues('worker'),
        recentJobNumbers(),
        getPref('lastStaff'),
      ]);
      setLists({ asset: a, location: l, project: p, staff: s, worker: w, jobs: j });
      if (last) setIssuedBy((v) => v || last);
    })().catch(() => undefined);
  }, []);

  // Live check: is this monitor already out?
  useEffect(() => {
    const a = asset.trim();
    if (!a) return setAlreadyOut(null);
    const t = setTimeout(() => {
      findOpenByAsset(a).then(setAlreadyOut).catch(() => undefined);
    }, 200);
    return () => clearTimeout(t);
  }, [asset]);

  const dirty = !!(asset || location || jobNumber || project || issuedTo || signature);
  const leave = useLeaveGuard(dirty && !saving);

  function clearError(k: keyof Errors) {
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  }

  async function onPickLocation(loc: string) {
    if (jobNumber || project) return;
    const last = await lastJobForLocation(loc).catch(() => null);
    if (last) {
      setJobNumber(last.job_number ?? '');
      setProject(last.project ?? '');
    }
  }

  async function onSave() {
    const e: Errors = {};
    if (!asset.trim()) e.asset = 'Scan or type the monitor’s asset number.';
    else if (alreadyOut) e.asset = `This monitor is already out with ${alreadyOut.issued_to}.`;
    if (!location.trim()) e.location = 'Where is the monitor going?';
    if (!issuedBy.trim()) e.issuedBy = 'Who is handing it out?';
    if (!issuedTo.trim()) e.issuedTo = 'Who is taking the monitor?';
    if (!signature) e.signature = 'The person taking the monitor needs to sign.';
    setErrors(e);
    if (Object.keys(e).length) {
      toast('Check the highlighted fields.', 'error');
      return;
    }
    setSaving(true);
    try {
      await issueMonitor({ asset, issuedOn, location, jobNumber, project, issuedBy, issuedTo, signature });
      toast(`Monitor ${asset.trim()} issued to ${issuedTo.trim()}`);
      leave(goBack);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const monitorCard = (
    <Card title="Monitor" icon="hardware-chip-outline">
      <AssetField
        value={asset}
        onChange={(v) => {
          setAsset(v);
          clearError('asset');
        }}
        options={lists.asset}
        error={errors.asset}
      />
      {alreadyOut ? (
        <View style={styles.warn}>
          <Icon name="warning" color={colors.warning} />
          <View style={styles.flex}>
            <Text style={styles.warnTitle}>Already out</Text>
            <Text style={styles.warnText}>
              Issued to {alreadyOut.issued_to} on {fmtDate(alreadyOut.issued_on)} at {alreadyOut.location}.
            </Text>
          </View>
          <Button
            label="Return it"
            variant="secondary"
            onPress={() => {
              leave(() => router.replace({ pathname: '/return', params: { asset: alreadyOut.asset } }));
            }}
          />
        </View>
      ) : null}
      <DateField label="Date issued" value={issuedOn} onChange={setIssuedOn} />
    </Card>
  );

  const jobCard = (
    <Card title="Where it’s going" icon="location-outline">
      <Combo
        label="Location / site"
        value={location}
        onChangeText={(v) => {
          setLocation(v);
          clearError('location');
        }}
        onPick={onPickLocation}
        options={lists.location}
        placeholder="e.g. Refinery north gate"
        error={errors.location}
        autoCapitalize="words"
      />
      <View style={styles.pair}>
        <View style={styles.jobCol}>
          <Combo label="Job #" optional value={jobNumber} onChangeText={setJobNumber} options={lists.jobs} placeholder="—" autoCapitalize="characters" />
        </View>
        <View style={styles.projCol}>
          <Combo label="Project" optional value={project} onChangeText={setProject} options={lists.project} placeholder="—" autoCapitalize="words" />
        </View>
      </View>
    </Card>
  );

  const signCard = (
    <Card title="Sign out" icon="person-outline">
      <Combo
        label="Issued to"
        value={issuedTo}
        onChangeText={(v) => {
          setIssuedTo(v);
          clearError('issuedTo');
        }}
        options={lists.worker}
        placeholder="Person taking the monitor"
        error={errors.issuedTo}
        autoCapitalize="words"
      />
      <SignaturePad
        label="Signature of person taking the monitor"
        signer={issuedTo.trim().split(' ')[0] || undefined}
        value={signature}
        onChange={(v) => {
          setSignature(v);
          clearError('signature');
        }}
        error={errors.signature}
      />
      <Combo
        label="Issued by"
        value={issuedBy}
        onChangeText={(v) => {
          setIssuedBy(v);
          clearError('issuedBy');
        }}
        options={lists.staff}
        placeholder="Your name"
        hint="Staff member handing it out — remembered for next time"
        error={errors.issuedBy}
        autoCapitalize="words"
      />
    </Card>
  );

  return (
    <Screen
      title="Issue a monitor"
      subtitle="Sign a 4-gas monitor out to someone"
      footer={
        <View style={styles.footer}>
          <Button label="Cancel" variant="secondary" onPress={goBack} style={styles.cancel} />
          <Button label="Issue monitor" icon="checkmark-circle" size="lg" onPress={onSave} loading={saving} style={styles.flex} />
        </View>
      }
    >
      {wide ? (
        <View style={styles.cols}>
          <View style={styles.col}>
            {monitorCard}
            {jobCard}
          </View>
          <View style={styles.col}>{signCard}</View>
        </View>
      ) : (
        <View style={styles.col}>
          {monitorCard}
          {jobCard}
          {signCard}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cols: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  col: { flex: 1, gap: 20 },
  projCol: { flex: 3 },
  pair: { flexDirection: 'row', gap: 12 },
  jobCol: { flex: 2 },
  footer: { flexDirection: 'row', gap: 12, maxWidth: 1232, width: '100%', alignSelf: 'center' },
  cancel: { minWidth: 140 },
  warn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,193,69,0.4)',
  },
  warnTitle: { color: colors.warning, fontWeight: '800', fontSize: 16 },
  warnText: { color: colors.text, fontSize: 15 },
});
