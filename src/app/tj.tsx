import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { goBack } from '@/components/Screen';
import { colors, radius, TOUCH } from '@/theme';

/**
 * Easter egg: hold the TJ button in Settings for 3 seconds.
 * The characters are cut-out style: each body has its mouth painted out, and the
 * mouth is drawn on top in two pieces so it can flap open on every syllable.
 */

const BEAT = 60000 / 128; // ms — 128 bpm, matches the beat loop

type Art = {
  body: number;
  top: number;
  bottom: number;
  w: number;
  h: number;
  mouth: { x: number; y: number; w: number; split: number; h: number };
};

const TIMMY: Art = {
  body: require('../../assets/tj/timmy-body.png'),
  top: require('../../assets/tj/timmy-mouth-top.png'),
  bottom: require('../../assets/tj/timmy-mouth-bottom.png'),
  w: 376,
  h: 729,
  mouth: { x: 151, y: 298, w: 62, split: 12, h: 35 },
};

const JIMMY: Art = {
  body: require('../../assets/tj/jimmy-body.png'),
  top: require('../../assets/tj/jimmy-mouth-top.png'),
  bottom: require('../../assets/tj/jimmy-mouth-bottom.png'),
  w: 331,
  h: 464,
  mouth: { x: 171, y: 232, w: 45, split: 10, h: 19 },
};

// What each one says, one mouth flap per piece.
const TIMMY_LINE = ['TIM', 'MY ', 'SAF-', 'SAF-', 'SAFE', 'TY'];
const JIMMY_LINE = ['AI ', 'SHIT, ', 'AI ', 'AI, ', 'SU', 'PA ', 'HACK', 'ER'];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// All sounds are synthesized (see assets/tj/sfx), so there's nothing licensed in here.
const SFX = {
  beat: require('../../assets/tj/sfx/beat.wav'),
  airhorn: require('../../assets/tj/sfx/airhorn.wav'),
  boing: require('../../assets/tj/sfx/boing.wav'),
  timmy: [
    require('../../assets/tj/sfx/timmy-1.wav'),
    require('../../assets/tj/sfx/timmy-2.wav'),
    require('../../assets/tj/sfx/timmy-3.wav'),
  ],
  jimmy: [
    require('../../assets/tj/sfx/jimmy-1.wav'),
    require('../../assets/tj/sfx/jimmy-2.wav'),
    require('../../assets/tj/sfx/jimmy-3.wav'),
  ],
};

/** Loads every sound once; play() restarts a clip from the top. */
function useSounds(muted: boolean) {
  const ref = useRef<{
    beat: AudioPlayer;
    airhorn: AudioPlayer;
    boing: AudioPlayer;
    timmy: AudioPlayer[];
    jimmy: AudioPlayer[];
  } | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    try {
      const all = {
        beat: createAudioPlayer(SFX.beat),
        airhorn: createAudioPlayer(SFX.airhorn),
        boing: createAudioPlayer(SFX.boing),
        timmy: SFX.timmy.map((s) => createAudioPlayer(s)),
        jimmy: SFX.jimmy.map((s) => createAudioPlayer(s)),
      };
      all.beat.loop = true;
      all.beat.volume = 0.7;
      all.boing.volume = 0.8;
      ref.current = all;
      all.airhorn.play();
      all.beat.play();
    } catch {
      // No audio on this device — the dance goes on silently.
    }
    return () => {
      const all = ref.current;
      ref.current = null;
      if (!all) return;
      for (const p of [all.beat, all.airhorn, all.boing, ...all.timmy, ...all.jimmy]) {
        try {
          p.pause();
          p.remove();
        } catch {
          // already gone
        }
      }
    };
  }, []);

  useEffect(() => {
    const all = ref.current;
    if (!all) return;
    for (const p of [all.beat, all.airhorn, all.boing, ...all.timmy, ...all.jimmy]) p.muted = muted;
  }, [muted]);

  return {
    hit(p: AudioPlayer | undefined) {
      if (!p || mutedRef.current) return;
      try {
        p.seekTo(0).catch(() => undefined);
        p.play();
      } catch {
        // ignore
      }
    },
    get: () => ref.current,
  };
}

export default function TJScreen() {
  const { width, height } = useWindowDimensions();
  const stageH = height - 100;
  const scale = Math.min((stageH * 0.6) / TIMMY.h, (width * 0.36) / TIMMY.w);

  const timmyMouth = useRef(new Animated.Value(0)).current;
  const jimmyMouth = useRef(new Animated.Value(0)).current;
  const [timmySaid, setTimmySaid] = useState('');
  const [jimmySaid, setJimmySaid] = useState('');
  const [speaker, setSpeaker] = useState<'timmy' | 'jimmy' | null>(null);
  const [muted, setMuted] = useState(false);
  const sounds = useSounds(muted);
  const soundsRef = useRef(sounds);
  soundsRef.current = sounds;

  // Boing on Timmy's wheelie (beat 5¼ of every 8-beat phrase, in step with WheelchairDance).
  useEffect(() => {
    let every: ReturnType<typeof setInterval> | undefined;
    const first = setTimeout(() => {
      const boing = () => soundsRef.current.hit(soundsRef.current.get()?.boing);
      boing();
      every = setInterval(boing, BEAT * 8);
    }, BEAT * 5.25);
    return () => {
      clearTimeout(first);
      if (every) clearInterval(every);
    };
  }, []);

  // Talking loop: Timmy, then Jimmy, then again.
  useEffect(() => {
    let live = true;
    const flap = (v: Animated.Value, long: boolean) =>
      new Promise<void>((done) =>
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: long ? 150 : 110, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: long ? 170 : 120, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]).start(() => done())
      );
    const say = async (who: 'timmy' | 'jimmy', line: string[], v: Animated.Value, set: (s: string) => void) => {
      let text = '';
      for (const [i, piece] of line.entries()) {
        if (!live) return;
        text += piece;
        set(text);
        const s = soundsRef.current;
        s.hit(s.get()?.[who][i % 3]);
        await flap(v, piece.length > 3);
        await wait(60);
      }
    };
    (async () => {
      await wait(500);
      while (live) {
        setTimmySaid('');
        setJimmySaid('');
        setSpeaker('timmy');
        await say('timmy', TIMMY_LINE, timmyMouth, setTimmySaid);
        await wait(700);
        if (!live) return;
        setSpeaker('jimmy');
        await say('jimmy', JIMMY_LINE, jimmyMouth, setJimmySaid);
        await wait(700);
        setSpeaker(null);
        await wait(1500);
      }
    })();
    return () => {
      live = false;
    };
  }, [timmyMouth, jimmyMouth]);

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#1B0B33', '#0A1A2F', '#06111F']} style={StyleSheet.absoluteFill} />
      <DiscoLights width={width} height={height} />
      <View style={[styles.floor, { height: height * 0.22 }]} />

      <SafeAreaView style={styles.flex}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
          >
            <Icon name="chevron-back" size={28} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={muted ? 'Sound on' : 'Mute'}
            onPress={() => setMuted((m) => !m)}
            style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}
          >
            <Icon name={muted ? 'volume-mute' : 'volume-high'} size={26} />
          </Pressable>
        </View>

        <View style={styles.stage}>
          <View style={styles.col}>
            <Bubble text={timmySaid} active={speaker === 'timmy'} maxWidth={width * 0.46} />
            <WheelchairDance>
              <Character art={TIMMY} scale={scale} open={timmyMouth} kind="drop" />
            </WheelchairDance>
          </View>
          <View style={styles.col}>
            <Bubble text={jimmySaid} active={speaker === 'jimmy'} maxWidth={width * 0.46} />
            <CrutchHop>
              <Character art={JIMMY} scale={scale} open={jimmyMouth} kind="split" />
            </CrutchHop>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

/** Body image with a two-piece mouth on top. */
function Character({
  art,
  scale,
  open,
  kind,
}: {
  art: Art;
  scale: number;
  open: Animated.Value;
  kind: 'drop' | 'split';
}) {
  const m = art.mouth;
  const s = scale;
  const topH = m.split * s;
  const botH = (m.h - m.split) * s;
  const gap = 18 * s; // how far the lower jaw drops when wide open

  return (
    <View style={{ width: art.w * s, height: art.h * s }}>
      <Image source={art.body} style={{ width: art.w * s, height: art.h * s }} />
      <View style={{ position: 'absolute', left: m.x * s, top: m.y * s, width: m.w * s, height: m.h * s }}>
        {kind === 'split' ? (
          // Braces: upper teeth stay put, lower teeth drop, dark mouth shows between.
          <>
            <Animated.View
              style={[
                styles.mouthInside,
                {
                  left: m.w * s * 0.08,
                  width: m.w * s * 0.84,
                  top: topH * 0.5,
                  height: botH + topH * 0.5 + gap,
                  borderRadius: 8 * s,
                  transformOrigin: 'top',
                  transform: [{ scaleY: open.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }],
                },
              ]}
            />
            <Animated.Image
              source={art.bottom}
              style={{
                position: 'absolute',
                top: topH,
                width: m.w * s,
                height: botH,
                transform: [{ translateY: open.interpolate({ inputRange: [0, 1], outputRange: [0, gap] }) }],
              }}
            />
            <Image source={art.top} style={{ position: 'absolute', top: 0, width: m.w * s, height: topH }} />
          </>
        ) : (
          // Open mouth: teeth stay put, the dark part stretches down.
          <>
            <Animated.Image
              source={art.bottom}
              style={{
                position: 'absolute',
                top: topH,
                width: m.w * s,
                height: botH,
                transformOrigin: 'top',
                transform: [{ scaleY: open.interpolate({ inputRange: [0, 1], outputRange: [0.12, 1.35] }) }],
              }}
            />
            <Image source={art.top} style={{ position: 'absolute', top: 0, width: m.w * s, height: topH }} />
          </>
        )}
      </View>
    </View>
  );
}

function useLoop(make: (v: Animated.Value) => Animated.CompositeAnimation) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(make(v));
    loop.start();
    return () => loop.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
  return v;
}

const step = (v: Animated.Value, to: number, beats = 1) =>
  Animated.timing(v, { toValue: to, duration: BEAT * beats, easing: Easing.inOut(Easing.sin), useNativeDriver: true });

/** Rock side to side, bounce on the beat, and pop a wheelie every few bars. */
function WheelchairDance({ children }: { children: React.ReactNode }) {
  // 0..8 = one 8-beat phrase
  const t = useLoop((v) =>
    Animated.sequence([
      Animated.timing(v, { toValue: 8, duration: BEAT * 8, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
    ])
  );
  const beats = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const rotate = t.interpolate({
    inputRange: [0, 1, 2, 3, 4, 5, 5.5, 6, 6.5, 7, 8],
    outputRange: ['-5deg', '5deg', '-5deg', '5deg', '-5deg', '0deg', '-14deg', '-16deg', '-14deg', '0deg', '-5deg'],
  });
  const translateY = t.interpolate({
    inputRange: beats.flatMap((b) => (b < 8 ? [b, b + 0.5] : [b])),
    outputRange: beats.flatMap((b) => (b < 8 ? [0, -14] : [0])),
  });
  return (
    <Animated.View style={{ transformOrigin: 'bottom', transform: [{ translateY }, { rotate }] }}>{children}</Animated.View>
  );
}

/** Hop on the crutches with a squash on landing, leaning left and right. */
function CrutchHop({ children }: { children: React.ReactNode }) {
  const t = useLoop((v) =>
    Animated.sequence([
      Animated.timing(v, { toValue: 4, duration: BEAT * 4, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
    ])
  );
  const hops = [0, 1, 2, 3, 4];
  const translateY = t.interpolate({
    inputRange: hops.flatMap((b) => (b < 4 ? [b, b + 0.12, b + 0.5, b + 0.9] : [b])),
    outputRange: hops.flatMap((b) => (b < 4 ? [0, 0, -38, -4] : [0])),
  });
  const scaleY = t.interpolate({
    inputRange: hops.flatMap((b) => (b < 4 ? [b, b + 0.08, b + 0.2, b + 0.9] : [b])),
    outputRange: hops.flatMap((b) => (b < 4 ? [1, 0.9, 1.04, 1] : [1])),
  });
  const rotate = t.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: ['-8deg', '8deg', '-8deg', '8deg', '-8deg'],
  });
  const translateX = t.interpolate({ inputRange: [0, 1, 2, 3, 4], outputRange: [-12, 12, -12, 12, -12] });
  return (
    <Animated.View style={{ transformOrigin: 'bottom', transform: [{ translateX }, { translateY }, { rotate }, { scaleY }] }}>
      {children}
    </Animated.View>
  );
}

function Bubble({ text, active, maxWidth }: { text: string; active: boolean; maxWidth: number }) {
  const pop = useRef(new Animated.Value(0)).current;
  const shown = text.length > 0;
  useEffect(() => {
    Animated.spring(pop, { toValue: shown ? 1 : 0, friction: 5, tension: 120, useNativeDriver: true }).start();
  }, [shown, pop]);
  return (
    <View style={styles.bubbleSlot}>
      <Animated.View
        style={[
          styles.bubble,
          { maxWidth },
          !active && styles.bubbleIdle,
          { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
        ]}
      >
        <Text style={styles.bubbleText}>{text || ' '}</Text>
        <View style={[styles.tail, { borderColor: active ? colors.accent : 'rgba(255,255,255,0.4)' }]} />
      </Animated.View>
    </View>
  );
}

const BEAM_COLORS = ['rgba(247,132,41,0.22)', 'rgba(80,160,255,0.18)', 'rgba(255,80,200,0.18)', 'rgba(120,255,160,0.14)'];

/** Sweeping stage lights. */
function DiscoLights({ width, height }: { width: number; height: number }) {
  const t = useLoop((v) =>
    Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: BEAT * 8, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: BEAT * 8, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])
  );
  const flash = useLoop((v) =>
    Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 80, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: BEAT - 80, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ])
  );
  const beamH = height * 1.3;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {BEAM_COLORS.map((c, i) => {
        const from = i % 2 ? 28 : -28;
        const rotate = t.interpolate({ inputRange: [0, 1], outputRange: [`${from}deg`, `${-from}deg`] });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              top: -beamH * 0.05,
              left: width * (0.15 + i * 0.23) - 60,
              width: 120,
              height: beamH,
              backgroundColor: c,
              borderBottomLeftRadius: 60,
              borderBottomRightRadius: 60,
              transformOrigin: 'top',
              transform: [{ rotate }],
            }}
          />
        );
      })}
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(247,132,41,0.06)', opacity: flash }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bgDeep, overflow: 'hidden' },
  flex: { flex: 1 },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderTopWidth: 2,
    borderTopColor: 'rgba(247,132,41,0.35)',
  },
  header: { paddingHorizontal: 24, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between' },
  back: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,38,64,0.8)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  stage: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-evenly',
    paddingBottom: 40,
  },
  col: { alignItems: 'center' },
  bubbleSlot: { height: 150, justifyContent: 'flex-end', marginBottom: 18 },
  bubble: {
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: colors.accent,
  },
  bubbleIdle: { borderColor: 'rgba(255,255,255,0.4)' },
  bubbleText: { color: colors.ink, fontSize: 28, fontWeight: '900', textAlign: 'center', letterSpacing: 0.5 },
  tail: {
    position: 'absolute',
    bottom: -14,
    alignSelf: 'center',
    left: '50%',
    marginLeft: -12,
    width: 24,
    height: 24,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
    borderRightWidth: 4,
    borderBottomWidth: 4,
  },
  mouthInside: { position: 'absolute', backgroundColor: '#2A1418' },
});
