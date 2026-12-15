import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { shared } from '@/theme/styles';

type Props = {
  label: string;
  value: boolean | null;
  onChange: (value: boolean) => void;
};

export function YesNoToggle({ label, value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={shared.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          onPress={() => onChange(true)}
          style={[styles.chip, value === true && styles.chipOn]}
        >
          <Text style={[styles.chipText, value === true && styles.chipTextOn]}>Yes</Text>
        </Pressable>
        <Pressable
          onPress={() => onChange(false)}
          style={[styles.chip, value === false && styles.chipOn]}
        >
          <Text style={[styles.chipText, value === false && styles.chipTextOn]}>No</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 17,
    fontWeight: '700',
  },
  chipTextOn: {
    color: colors.white,
  },
});
