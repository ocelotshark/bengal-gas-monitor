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
const LOGO_SOURCE = require('../../assets/bcr-logo.png');
const LOGO_WIDTH = 2024;
const LOGO_HEIGHT = 651;
const LOGO_DISPLAY_WIDTH = 520;
const LOGO_DISPLAY_HEIGHT = Math.round((LOGO_DISPLAY_WIDTH * LOGO_HEIGHT) / LOGO_WIDTH);

/** White → accent → white; ~3.5s each direction. */
const BREATHE_HALF_MS = 3500;

function useBengalLogoWebStyles() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const id = 'bengal-logo-web-styles';
    let style = document.getElementById(id) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = id;
      document.head.appendChild(style);
    }
    // Opacity-only breathe on a masked accent layer (compositor-friendly).
    style.textContent = `
img[alt="BENGAL"]{object-fit:contain!important;object-position:center center!important;}
@keyframes bengal-logo-breathe {
  0%, 100% { opacity: 0; }
  50% { opacity: 1; }
}
#logo-plate #bengal-breathe-tint,
#logo-plate .bengal-breathe-tint {
  background-color: ${colors.accent};
  -webkit-mask-size: contain;
  mask-size: contain;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-position: center;
  mask-position: center;
  animation: bengal-logo-breathe ${BREATHE_HALF_MS * 2}ms ease-in-out infinite;
  will-change: opacity;
  pointer-events: none;
}
`;
  }, []);
}

function useBengalBreatheOpacity() {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: BREATHE_HALF_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: BREATHE_HALF_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return opacity;
}

function useWebBreatheMask() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    const applyMask = () => {
      const img = document.querySelector(
        'img[alt="BENGAL"]',
      ) as HTMLImageElement | null;
      const tint = document.getElementById('bengal-breathe-tint');
      if (!img || !tint) return false;
      const src = img.currentSrc || img.src;
      if (!src) return false;
      const url = `url("${src}")`;
      tint.style.setProperty('-webkit-mask-image', url);
      tint.style.setProperty('mask-image', url);
      return true;
    };

    if (applyMask()) return;

    const obs = new MutationObserver(() => {
      if (applyMask()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });

    const imgPoll = window.setInterval(() => {
      if (applyMask()) window.clearInterval(imgPoll);
    }, 100);

    return () => {
      obs.disconnect();
      window.clearInterval(imgPoll);
    };
  }, []);
}

function BengalBreatheLogo() {
  const breatheOpacity = useBengalBreatheOpacity();
  useWebBreatheMask();

  return (
    <View style={styles.logoWrap}>
      <Image
        source={LOGO_SOURCE}
        accessibilityLabel="BENGAL"
        resizeMode="contain"
        style={[
          styles.logo,
          Platform.OS === 'web' ? ({ objectFit: 'contain' } as object) : null,
        ]}
      />
      {Platform.OS === 'web' ? (
        <View
          nativeID="bengal-breathe-tint"
          pointerEvents="none"
          style={styles.logoTint}
          {...({ className: 'bengal-breathe-tint' } as object)}
        />
      ) : (
        <Animated.Image
          source={LOGO_SOURCE}
          accessibilityElementsHidden
          importantForAccessibility="no"
          resizeMode="contain"
          tintColor={colors.accent}
          pointerEvents="none"
          style={[styles.logo, styles.logoTint, { opacity: breatheOpacity }]}
        />
      )}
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
          {/* Frosted clear plate — static; letters breathe white ↔ accent. */}
          <View style={styles.logoPlate} testID="logo-plate" nativeID="logo-plate">
            <BengalBreatheLogo />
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
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 0 0 1px rgba(247,132,41,0.12)',
        } as object)
      : null),
  },
  logoWrap: {
    width: LOGO_DISPLAY_WIDTH,
    height: LOGO_DISPLAY_HEIGHT,
    maxWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: LOGO_DISPLAY_WIDTH,
    height: LOGO_DISPLAY_HEIGHT,
    maxWidth: '100%',
  },
  logoTint: {
    position: 'absolute',
    top: 0,
    left: 0,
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
