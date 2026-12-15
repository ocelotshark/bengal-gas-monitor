import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors } from '@/theme/colors';

/** Full BENGAL wordmark from PDF crop + padding — keep in sync with assets/bcr-logo.png. */
const LOGO_WIDTH = 2024;
const LOGO_HEIGHT = 651;
const LOGO_DISPLAY_WIDTH = 520;
const LOGO_DISPLAY_HEIGHT = Math.round((LOGO_DISPLAY_WIDTH * LOGO_HEIGHT) / LOGO_WIDTH);

function useBengalLogoContainFix() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const id = 'bengal-logo-contain-fix';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent =
      'img[alt="BENGAL"]{object-fit:contain!important;object-position:center center!important;}';
    document.head.appendChild(style);
  }, []);
}

export default function HomeScreen() {
  useBengalLogoContainFix();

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
          {/* Custom glass plate — overflow visible so glyphs are never clipped. */}
          <View style={styles.logoPlate} testID="logo-plate" nativeID="logo-plate">
            <LinearGradient
              colors={['rgba(247,132,41,0.32)', 'rgba(247,132,41,0.06)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoGlow}
              pointerEvents="none"
            />
            <Image
              source={require('../../assets/bcr-logo.png')}
              accessibilityLabel="BENGAL"
              resizeMode="contain"
              style={[
                styles.logo,
                Platform.OS === 'web' ? ({ objectFit: 'contain' } as object) : null,
              ]}
            />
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
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  logoGlow: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
  },
  logo: {
    width: LOGO_DISPLAY_WIDTH,
    height: LOGO_DISPLAY_HEIGHT,
    maxWidth: '100%',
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
