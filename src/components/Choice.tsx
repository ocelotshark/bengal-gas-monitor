import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, TOUCH } from '@/theme';
import { Label } from './Field';
import { Icon, type IconName } from './Icon';

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  icon?: IconName;
  tone?: 'accent' | 'danger' | 'success';
  count?: number;
};

const TONES = {
  accent: { bg: colors.accentSoft, border: colors.accent, fg: colors.accent },
  danger: { bg: colors.dangerSoft, border: colors.danger, fg: colors.danger },
  success: { bg: colors.successSoft, border: colors.success, fg: colors.success },
};

/** Segmented choice — used for tabs and Yes/No questions. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  error,
}: {
  label?: string;
  value: T | null;
  options: ChoiceOption<T>[];
  onChange: (v: T) => void;
  error?: string | null;
}) {
  return (
    <View style={styles.wrap}>
      {label ? <Label text={label} /> : null}
      <View style={[styles.row, !!error && styles.rowError]}>
        {options.map((o) => {
          const on = o.value === value;
          const tone = TONES[o.tone ?? 'accent'];
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(o.value)}
              style={({ pressed }) => [
                styles.opt,
                on && { backgroundColor: tone.bg, borderColor: tone.border },
                pressed && !on && styles.pressed,
              ]}
            >
              {o.icon ? <Icon name={o.icon} size={20} color={on ? tone.fg : colors.textMuted} /> : null}
              <Text style={[styles.text, on && { color: tone.fg }]}>{o.label}</Text>
              {o.count != null ? (
                <View style={[styles.count, on && { backgroundColor: tone.border }]}>
                  <Text style={[styles.countText, on && styles.countTextOn]}>{o.count}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: {
    flexDirection: 'row',
    gap: 6,
    padding: 4,
    borderRadius: radius.md + 4,
    backgroundColor: colors.bgDeep,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowError: { borderColor: colors.danger },
  opt: {
    flex: 1,
    minHeight: TOUCH - 8,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 12,
  },
  pressed: { backgroundColor: colors.surface },
  text: { color: colors.textMuted, fontSize: 17, fontWeight: '700' },
  count: { minWidth: 26, paddingHorizontal: 7, height: 24, borderRadius: 12, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  countText: { color: colors.textMuted, fontWeight: '800', fontSize: 13 },
  countTextOn: { color: '#1A0E03' },
  error: { color: colors.danger, fontSize: 14, fontWeight: '600' },
});
