import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AutocompleteField } from '@/components/AutocompleteField';
import { FormField } from '@/components/FormField';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SignaturePad } from '@/components/SignaturePad';
import { todayLocalDate } from '@/db/database';
import { createIssue } from '@/db/issuances';
import { listMemory } from '@/db/memory';
import { colors } from '@/theme/colors';
import { isValidDateInput } from '@/utils/dates';
import { readNfcAssetNumber } from '@/utils/nfc';

export default function IssueScreen() {
  const [assetId, setAssetId] = useState('');
  const [issuedAt, setIssuedAt] = useState(todayLocalDate());
  const [location, setLocation] = useState('');
  const [jobNumber, setJobNumber] = useState('');
  const [projectName, setProjectName] = useState('');
  const [issuerName, setIssuerName] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [signature, setSignature] = useState('');
  const [nfcStatus, setNfcStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const [assets, setAssets] = useState<string[]>([]);
  const [issuers, setIssuers] = useState<string[]>([]);
  const [receivers, setReceivers] = useState<string[]>([]);
  const [projects, setProjects] = useState<string[]>([]);

  const refreshMemory = useCallback(async () => {
    const [a, i, r, p] = await Promise.all([
      listMemory('asset'),
      listMemory('issuer'),
      listMemory('receiver'),
      listMemory('project'),
    ]);
    setAssets(a.map((x) => x.value));
    setIssuers(i.map((x) => x.value));
    setReceivers(r.map((x) => x.value));
    setProjects(p.map((x) => x.value));
  }, []);

  useEffect(() => {
    refreshMemory().catch(() => undefined);
  }, [refreshMemory]);

  async function onScanNfc() {
    setNfcStatus('Starting NFC…');
    try {
      const value = await readNfcAssetNumber(setNfcStatus);
      if (value) {
        setAssetId(value);
        setNfcStatus(`Asset #${value} loaded from NFC`);
      }
    } catch (err) {
      setNfcStatus(err instanceof Error ? err.message : 'NFC scan failed');
    }
  }

  async function onSave() {
    if (!isValidDateInput(issuedAt)) {
      Alert.alert('Invalid date', 'Use YYYY-MM-DD for the issue date.');
      return;
    }
    if (!signature) {
      Alert.alert('Signature required', 'Have the ISSUED TO person sign before saving.');
      return;
    }
    setSaving(true);
    try {
      await createIssue({
        assetId,
        issuedAt,
        location,
        jobNumber,
        projectName,
        issuerName,
        receiverName,
        issueSignature: signature,
      });
      Alert.alert('Issued', `Asset ${assetId.trim()} has been issued.`, [
        { text: 'OK', onPress: () => router.replace('/') },
      ]);
    } catch (err) {
      Alert.alert('Could not issue', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <GlassBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader title="Issue Monitor" subtitle="4Gas monitor sign-out" />
          <GlassCard>
            <AutocompleteField
              label="Asset ID #"
              value={assetId}
              onChangeText={setAssetId}
              suggestions={assets}
              placeholder="Scan NFC or type asset number"
            />
            <PrimaryButton label="Scan NFC" variant="glass" onPress={onScanNfc} />
            {nfcStatus ? <Text style={styles.nfcStatus}>{nfcStatus}</Text> : null}

            <FormField
              label="Date Issued"
              value={issuedAt}
              onChangeText={setIssuedAt}
              placeholder="YYYY-MM-DD"
              autoCapitalize="none"
              hint="Defaults to today"
            />
            <FormField
              label="Location / Site"
              value={location}
              onChangeText={setLocation}
              placeholder="Job site or yard"
            />
            <FormField
              label="Job # (optional)"
              value={jobNumber}
              onChangeText={setJobNumber}
              placeholder="Job number"
            />
            <AutocompleteField
              label="Project (optional)"
              value={projectName}
              onChangeText={setProjectName}
              suggestions={projects}
              placeholder="Project name"
            />
            <AutocompleteField
              label="RECEIVED BY"
              value={issuerName}
              onChangeText={setIssuerName}
              suggestions={issuers}
              placeholder="Staff handing out the monitor"
              hint="Pick from memory or type a new name"
            />
            <AutocompleteField
              label="ISSUED TO"
              value={receiverName}
              onChangeText={setReceiverName}
              suggestions={receivers}
              placeholder="Person receiving the monitor"
            />
            <SignaturePad
              label="ISSUED TO Signature"
              value={signature}
              onChange={setSignature}
            />
            <View style={styles.actions}>
              <PrimaryButton
                label={saving ? 'Saving…' : 'Save Issue'}
                onPress={onSave}
                disabled={saving}
              />
            </View>
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 28,
    paddingVertical: 16,
    paddingBottom: 40,
  },
  nfcStatus: {
    color: colors.textMuted,
    marginTop: 8,
    marginBottom: 8,
    fontSize: 13,
  },
  actions: {
    marginTop: 8,
  },
});
