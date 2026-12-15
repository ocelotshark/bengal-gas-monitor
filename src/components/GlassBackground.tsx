import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, gradients } from '@/theme/colors';

type Props = {
  children: ReactNode;
};

export function GlassBackground({ children }: Props) {
  return (
    <LinearGradient colors={[...gradients.background]} style={styles.root}>
      <View style={styles.orbOrange} />
      <View style={styles.orbBlue} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        {children}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  safe: {
    flex: 1,
  },
  orbOrange: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: colors.accentGlow,
    top: -80,
    right: -60,
    opacity: 0.35,
  },
  orbBlue: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(70, 140, 220, 0.28)',
    bottom: 40,
    left: -80,
  },
});
