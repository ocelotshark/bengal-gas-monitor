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

/** One-way sweep; pause sits outside the timed pass. */
const SHIMMER_TRAVEL = 780;
const SHIMMER_PASS_MS = 5200;
const SHIMMER_PAUSE_MS = 1400;

function useBengalLogoWebStyles() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const id = 'bengal-logo-web-styles';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    // CSS transform-only shimmer on web → compositor 60fps; backdrop-filter stays static.
    style.textContent = `
img[alt="BENGAL"]{object-fit:contain!important;object-position:center center!important;}
@keyframes bengal-logo-shimmer {
  0% { transform: translate3d(-${SHIMMER_TRAVEL}px, 0, 0); }
  78.8% { transform: translate3d(${SHIMMER_TRAVEL}px, 0, 0); }
  100% { transform: translate3d(${SHIMMER_TRAVEL}px, 0, 0); }
}
#logo-plate .bengal-shimmer-band,
#logo-plate #bengal-shimmer-band {
  animation: bengal-logo-shimmer ${SHIMMER_PASS_MS + SHIMMER_PAUSE_MS}ms cubic-bezier(0.45, 0, 0.55, 1) infinite;
  will-change: transform;
  backface-visibility: hidden;
  transform: translate3d(-${SHIMMER_TRAVEL}px, 0, 0);
}
#logo-plate .bengal-shimmer-clip {
  transform: translateZ(0);
  contain: paint;
}
`;
    document.head.appendChild(style);
  }, []);
}

function useNativeLogoShimmer() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: SHIMMER_PASS_MS,
          easing: Easing.bezier(0.45, 0, 0.55, 1),
          useNativeDriver: true,
        }),
        Animated.delay(SHIMMER_PAUSE_MS),
        Animated.timing(progress, {
          toValue: 0,
          duration: 1,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  return progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-SHIMMER_TRAVEL, SHIMMER_TRAVEL],
  });
}

function LogoShimmerBand() {
  const translateX = useNativeLogoShimmer();

  // Static skew wrapper + translateX-only animated child (native driver / CSS).
  const band = (
    <View style={styles.shimmerSkew} pointerEvents="none">
      {Platform.OS === 'web' ? (
        <View
          style={styles.shimmerBand}
          nativeID="bengal-shimmer-band"
          {...({ className: 'bengal-shimmer-band' } as object)}
        >
          <LinearGradient
            colors={[
              'transparent',
              'rgba(255,255,255,0.05)',
              'rgba(247,132,41,0.32)',
              'rgba(255,255,255,0.28)',
              'rgba(247,132,41,0.2)',
              'transparent',
            ]}
            locations={[0, 0.3, 0.45, 0.52, 0.62, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
      ) : (
        <Animated.View
          style={[styles.shimmerBand, { transform: [{ translateX }] }]}
        >
          <LinearGradient
            colors={[
              'transparent',
              'rgba(255,255,255,0.05)',
              'rgba(247,132,41,0.32)',
              'rgba(255,255,255,0.28)',
              'rgba(247,132,41,0.2)',
              'transparent',
            ]}
            locations={[0, 0.3, 0.45, 0.52, 0.62, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );

  return (
    <View
      style={styles.shimmerClip}
      pointerEvents="none"
      {...(Platform.OS === 'web' ? ({ className: 'bengal-shimmer-clip' } as object) : null)}
    >
      {band}
    </View>
  );
}

export default function HomeScreen() {
  useBengalLogoWebStyles();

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
            <LogoShimmerBand />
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
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    ...(Platform.OS === 'web'
      ? ({
          // Static frost only — never animated (avoids per-frame blur cost).
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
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
  shimmerSkew: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    transform: [{ rotate: '18deg' }],
  },
  shimmerBand: {
    position: 'absolute',
    top: -48,
    bottom: -48,
    width: 72,
    left: '50%',
    marginLeft: -36,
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
