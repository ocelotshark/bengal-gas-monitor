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
import { YesNoToggle } from '@/components/YesNoToggle';
import { todayLocalDate } from '@/db/database';
import {
  completeReturn,
  getOpenIssueByAsset,
  searchAssetSuggestions,
} from '@/db/issuances';
import { listMemory } from '@/db/memory';
import type { IssuanceRecord } from '@/db/types';
import { colors } from '@/theme/colors';
import { formatDisplayDate, isValidDateInput } from '@/utils/dates';
import { readNfcAssetNumber } from '@/utils/nfc';

export default function ReturnScreen() {
  const [assetId, setAssetId] = useState('');
  const [assetSuggestions, setAssetSuggestions] = useState<string[]>([]);
  const [openIssue, setOpenIssue] = useState<IssuanceRecord | null>(null);
  const [returnedAt, setReturnedAt] = useState(todayLocalDate());
  const [damaged, setDamaged] = useState<boolean | null>(false);
  const [comments, setComments] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receivers, setReceivers] = useState<string[]>([]);
  const [signature, setSignature] = useState('');
  const [nfcStatus, setNfcStatus] = useState('');
  const [lookupMsg, setLookupMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const refreshSuggestions = useCallback(async (q: string) => {
    // Return RECEIVED BY is staff (same memory as Issue RECEIVED BY / issuer).
    const [assets, staff] = await Promise.all([
      searchAssetSuggestions(q),
      listMemory('issuer'),
    ]);
    setAssetSuggestions(assets);
    setReceivers(staff.map((r) => r.value));
  }, []);

  useEffect(() => {
    refreshSuggestions('').catch(() => undefined);
  }, [refreshSuggestions]);

  async function lookupAsset(value: string) {
    setAssetId(value);
    refreshSuggestions(value).catch(() => undefined);
    if (!value.trim()) {
      setOpenIssue(null);
      setLookupMsg('');
      return;
    }
    try {
      const found = await getOpenIssueByAsset(value);
      setOpenIssue(found);
      setLookupMsg(
        found
          ? `Open issue #${found.id} — issued ${formatDisplayDate(found.issued_at)} at ${found.location}`
          : 'No open issue found for this asset'
      );
    } catch (err) {
      setLookupMsg(err instanceof Error ? err.message : 'Lookup failed');
    }
  }

  async function onScanNfc() {
    setNfcStatus('Starting NFC…');
    try {
      const value = await readNfcAssetNumber(setNfcStatus);
      if (value) {
        setNfcStatus(`Asset #${value} loaded from NFC`);
        await lookupAsset(value);
      }
    } catch (err) {
      setNfcStatus(err instanceof Error ? err.message : 'NFC scan failed');
    }
  }

  async function onSave() {
    if (!openIssue) {
      Alert.alert('No open issue', 'Select an asset with an open issue first.');
      return;
    }
    if (!isValidDateInput(returnedAt)) {
      Alert.alert('Invalid date', 'Use YYYY-MM-DD for the return date.');
      return;
    }
    if (damaged === null) {
      Alert.alert('Damage required', 'Select Yes or No for damage.');
      return;
    }
    if (!signature) {
      Alert.alert('Signature required', 'Have the ISSUED TO person sign before saving.');
      return;
    }
    setSaving(true);
    try {
      await completeReturn({
        issuanceId: openIssue.id,
        returnedAt,
        damaged,
        comments,
        returnReceiverName: receiverName,
        returnSignature: signature,
      });
      Alert.alert('Returned', `Asset ${openIssue.asset_id} has been returned.`, [
        { text: 'OK', onPress: () => router.replace('/') },
      ]);
    } catch (err) {
      Alert.alert('Could not return', err instanceof Error ? err.message : 'Unknown error');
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
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ScreenHeader title="Return Monitor" subtitle="4Gas monitor sign-in" />
          <GlassCard>
            <AutocompleteField
              label="Asset ID #"
              value={assetId}
              onChangeText={lookupAsset}
              suggestions={assetSuggestions}
              onSelectSuggestion={lookupAsset}
              placeholder="Type or scan asset number"
            />
            <PrimaryButton label="Scan NFC" variant="glass" onPress={onScanNfc} />
            {nfcStatus ? <Text style={styles.meta}>{nfcStatus}</Text> : null}
            {lookupMsg ? <Text style={styles.meta}>{lookupMsg}</Text> : null}

            {openIssue ? (
              <View style={styles.summary}>
                <Text style={styles.summaryTitle}>Open issue</Text>
                <Text style={styles.summaryLine}>RECEIVED BY: {openIssue.issuer_name}</Text>
                <Text style={styles.summaryLine}>ISSUED TO: {openIssue.receiver_name}</Text>
                <Text style={styles.summaryLine}>
                  Job / Project: {openIssue.job_number || '—'} / {openIssue.project_name || '—'}
                </Text>
              </View>
            ) : null}

            <FormField
              label="Date Returned"
              value={returnedAt}
              onChangeText={setReturnedAt}
              placeholder="YYYY-MM-DD"
              hint="Defaults to today"
            />
            <YesNoToggle label="Damaged?" value={damaged} onChange={setDamaged} />
            <FormField
              label="Comments (optional)"
              value={comments}
              onChangeText={setComments}
              placeholder="Notes about condition or handoff"
              multiline
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />
            <AutocompleteField
              label="RECEIVED BY"
              value={receiverName}
              onChangeText={setReceiverName}
              suggestions={receivers}
              placeholder="Staff taking the return"
              hint="Same role as Issue RECEIVED BY"
            />
            <SignaturePad
              label="ISSUED TO Signature"
              value={signature}
              onChange={setSignature}
            />
            <PrimaryButton
              label={saving ? 'Saving…' : 'Save Return'}
              onPress={onSave}
              disabled={saving || !openIssue}
            />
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
  meta: {
    color: colors.textMuted,
    marginTop: 8,
    marginBottom: 4,
    fontSize: 13,
  },
  summary: {
    marginVertical: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accent,
    gap: 4,
  },
  summaryTitle: {
    color: colors.white,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryLine: {
    color: colors.text,
    fontSize: 14,
  },
});
