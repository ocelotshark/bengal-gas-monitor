import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, gradients } from '@/theme/colors';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'accent' | 'glass' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
  large?: boolean;
};

export function PrimaryButton({
  label,
  onPress,
  variant = 'accent',
  disabled,
  style,
  large,
}: Props) {
  if (variant === 'accent') {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.wrap,
          large && styles.large,
          style,
          (pressed || disabled) && { opacity: disabled ? 0.45 : 0.88 },
        ]}
      >
        <LinearGradient colors={[...gradients.accentButton]} style={styles.gradient}>
          <Text style={[styles.label, large && styles.largeLabel]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.wrap,
        styles.glass,
        variant === 'danger' && styles.danger,
        large && styles.large,
        style,
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.88 },
      ]}
    >
      <Text style={[styles.label, large && styles.largeLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 18,
    overflow: 'hidden',
    minHeight: 54,
  },
  large: {
    minHeight: 88,
    borderRadius: 24,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  glass: {
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  danger: {
    borderColor: 'rgba(255,92,92,0.55)',
    backgroundColor: 'rgba(255,92,92,0.18)',
  },
  label: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  largeLabel: {
    fontSize: 26,
    letterSpacing: 1.4,
  },
});
