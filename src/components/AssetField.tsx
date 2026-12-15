import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNfcAsset } from '@/lib/nfc';
import { colors, radius, TOUCH } from '@/theme';
import { Combo } from './Combo';
import { useFeedback } from './Feedback';
import { Icon } from './Icon';

type Props = {
  value: string;
  onChange: (v: string) => void;
  /** Called for picks and NFC scans — i.e. "this is the final value". */
  onCommit?: (v: string) => void;
  options: string[];
  error?: string | null;
  hint?: string;
};

/** Asset # input. Listens for NFC tags the whole time it's on screen. */
export function AssetField({ value, onChange, onCommit, options, error, hint }: Props) {
  const { toast } = useFeedback();
  const nfc = useNfcAsset(
    (asset) => {
      onChange(asset);
      onCommit?.(asset);
      toast(`Scanned monitor ${asset}`, 'info');
    },
    () => toast('That tag doesn’t have an asset number on it.', 'error')
  );

  const badge = (() => {
    switch (nfc.state) {
      case 'listening':
        return { icon: 'radio-outline' as const, text: 'NFC ready', color: colors.success, onPress: undefined };
      case 'disabled':
        return { icon: 'radio-outline' as const, text: 'NFC is off — tap to turn on', color: colors.warning, onPress: nfc.openSettings };
      case 'error':
        return { icon: 'radio-outline' as const, text: 'NFC error — tap to retry', color: colors.danger, onPress: nfc.retry };
      default:
        return null;
    }
  })();

  return (
    <View style={styles.wrap}>
      <Combo
        label="Asset #"
        value={value}
        onChangeText={(v) => onChange(v.replace(/\s+/g, ''))}
        onPick={onCommit}
        onSubmitEditing={() => onCommit?.(value)}
        options={options}
        placeholder={nfc.state === 'listening' ? 'Tap tag or type #' : 'e.g. 1042'}
        keyboardType="number-pad"
        returnKeyType="done"
        error={error}
        hint={hint}
        style={styles.input}
      />
      {badge ? (
        <Pressable onPress={badge.onPress} disabled={!badge.onPress} style={styles.badge}>
          <Icon name={badge.icon} size={16} color={badge.color} />
          <Text style={[styles.badgeText, { color: badge.color }]}>{badge.text}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  input: { fontSize: 26, fontWeight: '800', letterSpacing: 1, minHeight: TOUCH + 8 },
  badge: {
    position: 'absolute',
    right: 0,
    top: -4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.bgDeep,
  },
  badgeText: { fontSize: 13, fontWeight: '700' },
});
