import { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '@/theme/colors';
import { shared } from '@/theme/styles';

type Props = TextInputProps & {
  label: string;
  hint?: string;
  rightSlot?: ReactNode;
};

export function FormField({ label, hint, rightSlot, style, ...rest }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={shared.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          placeholderTextColor={colors.textDim}
          style={[shared.input, rightSlot ? styles.inputWithSlot : null, style]}
          {...rest}
        />
        {rightSlot}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputWithSlot: {
    flex: 1,
  },
  hint: {
    color: colors.textDim,
    fontSize: 12,
    marginTop: 6,
  },
});
