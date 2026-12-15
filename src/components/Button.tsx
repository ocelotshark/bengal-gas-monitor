import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, TOUCH } from '@/theme';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: IconName;
  size?: 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

const FG: Record<Variant, string> = {
  primary: '#1A0E03',
  secondary: colors.text,
  ghost: colors.accent,
  danger: colors.danger,
};

export function Button({ label, onPress, variant = 'primary', icon, size = 'md', disabled, loading, style }: Props) {
  const fg = FG[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' && styles.lg,
        styles[variant],
        pressed && pressedStyle[variant],
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : icon ? (
          <Icon name={icon} color={fg} size={size === 'lg' ? 24 : 20} />
        ) : null}
        <Text style={[styles.label, size === 'lg' && styles.labelLg, { color: fg }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH,
    paddingHorizontal: 20,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lg: { minHeight: 64, paddingHorizontal: 28 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
  labelLg: { fontSize: 19 },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: 'rgba(255,107,107,0.4)' },
  disabled: { opacity: 0.45 },
});

const pressedStyle = StyleSheet.create({
  primary: { backgroundColor: colors.accentPressed },
  secondary: { backgroundColor: colors.surfacePressed },
  ghost: { backgroundColor: colors.accentSoft },
  danger: { backgroundColor: 'rgba(255,107,107,0.24)' },
});
