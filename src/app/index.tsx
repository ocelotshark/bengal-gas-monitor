import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors } from '@/theme/colors';

/** Padded white BENGAL wordmark asset ratio (1912×427). */
const LOGO_ASPECT = 1912 / 427;

export default function HomeScreen() {
  return (
    <GlassBackground>
      <View style={styles.screen}>
        <Pressable
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          style={({ pressed }) => [styles.gear, pressed && { opacity: 0.75 }]}
        >
          <Text style={styles.gearIcon}>⚙</Text>
        </Pressable>

        <View style={styles.hero}>
          <GlassCard style={styles.logoCard}>
            <LinearGradient
              colors={['rgba(247,132,41,0.28)', 'rgba(247,132,41,0.05)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoGlow}
            />
            <View style={styles.logoFrame}>
              <Image
                source={require('../../assets/bcr-logo.png')}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="BENGAL"
              />
            </View>
          </GlassCard>

          <Text style={styles.subtitle}>Gas Monitor Issuance</Text>
          <Text style={styles.tagline}>
            Issue, return, and export 4Gas monitor logs offline.
          </Text>
        </View>

        <GlassCard style={styles.actions}>
          <PrimaryButton
            label="ISSUE"
            large
            onPress={() => router.push('/issue')}
            style={styles.actionBtn}
          />
          <PrimaryButton
            label="RETURN"
            large
            variant="glass"
            onPress={() => router.push('/return')}
            style={styles.actionBtn}
          />
          <PrimaryButton
            label="LOGS"
            large
            variant="glass"
            onPress={() => router.push('/logs')}
            style={styles.actionBtn}
          />
        </GlassCard>
      </View>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 36,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  gear: {
    position: 'absolute',
    top: 18,
    right: 24,
    zIndex: 5,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  gearIcon: {
    color: colors.text,
    fontSize: 26,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
    width: '100%',
  },
  logoCard: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    marginBottom: 20,
    paddingVertical: 28,
    paddingHorizontal: 36,
    borderColor: 'rgba(247, 132, 41, 0.45)',
    overflow: 'hidden',
  },
  logoGlow: {
    ...StyleSheet.absoluteFill,
  },
  logoFrame: {
    width: '100%',
    maxWidth: 560,
    aspectRatio: LOGO_ASPECT,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  subtitle: {
    marginTop: 4,
    color: colors.accent,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  tagline: {
    marginTop: 10,
    color: colors.textMuted,
    fontSize: 15,
    textAlign: 'center',
    maxWidth: 520,
  },
  actions: {
    gap: 14,
    padding: 22,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  actionBtn: {
    width: '100%',
  },
});
