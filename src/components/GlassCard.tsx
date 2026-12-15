import { BlurView } from 'expo-blur';
import { ReactNode } from 'react';
import { Platform, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';

type Props = {
  children: ReactNode;
  style?: ViewStyle;
};

export function GlassCard({ children, style }: Props) {
  if (Platform.OS === 'web') {
    return <View style={[styles.card, styles.webFallback, style]}>{children}</View>;
  }

  return (
    <BlurView intensity={35} tint="dark" style={[styles.card, style]}>
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    overflow: 'hidden',
    padding: 20,
  },
  webFallback: {
    backgroundColor: 'rgba(18, 42, 66, 0.72)',
  },
});

