import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, TOUCH } from '@/theme';

export type FieldProps = TextInputProps & {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string | null;
  accessory?: ReactNode;
  below?: ReactNode;
};

export const Field = forwardRef<ComponentRef<typeof TextInput>, FieldProps>(function Field(
  { label, optional, hint, error, accessory, below, style, multiline, ...input },
  ref
) {
  return (
    <View style={styles.wrap}>
      <Label text={label} optional={optional} />
      <View style={styles.row}>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textDim}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          multiline={multiline}
          style={[styles.input, multiline && styles.multiline, !!error && styles.inputError, style]}
          {...input}
        />
        {accessory}
      </View>
      {below}
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
});

export function Label({ text, optional }: { text: string; optional?: boolean }) {
  return (
    <Text style={styles.label}>
      {text}
      {optional ? <Text style={styles.optional}>  optional</Text> : null}
    </Text>
  );
}

export const fieldStyles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 14, fontWeight: '600' },
});

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  label: { color: colors.textMuted, fontSize: 14, fontWeight: '700', letterSpacing: 0.4 },
  optional: { color: colors.textDim, fontWeight: '500', letterSpacing: 0 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: TOUCH,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgDeep,
    color: colors.text,
    fontSize: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  hint: { color: colors.textDim, fontSize: 14 },
  error: fieldStyles.error,
});
