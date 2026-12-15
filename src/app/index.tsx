import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors } from '@/theme/colors';

/** Full BENGAL wordmark from PDF crop + padding — keep in sync with assets/bcr-logo.png. */
const LOGO_WIDTH = 2024;
const LOGO_HEIGHT = 651;
const LOGO_ASPECT = LOGO_WIDTH / LOGO_HEIGHT;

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
          {/* Custom glass plate — do NOT use overflow:hidden (clips glyphs). */}
          <View style={styles.logoPlate} testID="logo-plate" nativeID="logo-plate">
            <LinearGradient
              colors={['rgba(247,132,41,0.32)', 'rgba(247,132,41,0.06)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoGlow}
              pointerEvents="none"
            />
            <View style={styles.logoFrame} testID="logo-frame" nativeID="logo-frame">
              <Image
                source={require('../../assets/bcr-logo.png')}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="BENGAL"
                // RN Web can force object-fit:fill when both width+height are set;
                // keep width-driven aspect sizing so the full padded glyph renders.
                {...({ objectFit: 'contain' } as object)}
              />
            </View>
          </View>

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
  logoPlate: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    marginBottom: 22,
    paddingVertical: 48,
    paddingHorizontal: 52,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(247, 132, 41, 0.55)',
    backgroundColor: 'rgba(18, 42, 66, 0.55)',
    // Critical: never clip the wordmark
    overflow: 'visible',
  },
  logoGlow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
  },
  logoFrame: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  logo: {
    width: '100%',
    aspectRatio: LOGO_ASPECT,
    // Do not set height:'100%' — that makes RN Web use object-fit:fill and can clip.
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
