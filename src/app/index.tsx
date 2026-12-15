import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors } from '@/theme/colors';

/** Full BENGAL wordmark from PDF crop + padding — keep in sync with assets/bcr-logo.png. */
const LOGO_WIDTH = 2024;
const LOGO_HEIGHT = 651;
const LOGO_DISPLAY_WIDTH = 520;
const LOGO_DISPLAY_HEIGHT = Math.round((LOGO_DISPLAY_WIDTH * LOGO_HEIGHT) / LOGO_WIDTH);

const SHIMMER_TRAVEL = 820;
const SHIMMER_DURATION_MS = 3200;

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

function useLogoPlateShimmer() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: SHIMMER_DURATION_MS,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(900),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-SHIMMER_TRAVEL, SHIMMER_TRAVEL],
  });

  return translateX;
}

export default function HomeScreen() {
  useBengalLogoContainFix();
  const shimmerX = useLogoPlateShimmer();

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
          {/* Frosted clear plate — overflow visible so glyphs are never clipped. */}
          <View style={styles.logoPlate} testID="logo-plate" nativeID="logo-plate">
            <View style={styles.shimmerClip} pointerEvents="none">
              <Animated.View
                style={[styles.shimmerBand, { transform: [{ translateX: shimmerX }, { rotate: '18deg' }] }]}
              >
                <LinearGradient
                  colors={[
                    'transparent',
                    'rgba(255,255,255,0.04)',
                    'rgba(247,132,41,0.28)',
                    'rgba(255,255,255,0.22)',
                    'rgba(247,132,41,0.18)',
                    'transparent',
                  ]}
                  locations={[0, 0.28, 0.42, 0.5, 0.58, 1]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            </View>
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
    borderColor: 'rgba(247, 132, 41, 0.42)',
    // Frosted clear — no orange fill gradient.
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 0 0 1px rgba(247,132,41,0.12)',
        } as object)
      : null),
  },
  shimmerClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 24,
    overflow: 'hidden',
  },
  shimmerBand: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 140,
    left: '50%',
    marginLeft: -70,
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
