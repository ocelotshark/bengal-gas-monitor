import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { encodeSignature, strokeToPath, type Point } from '@/lib/signature';
import { colors, radius } from '@/theme';
import { Label } from './Field';
import { Icon } from './Icon';
import { useScrollLock } from './ScrollLock';

type Props = {
  label: string;
  signer?: string;
  value: string;
  onChange: (encoded: string) => void;
  error?: string | null;
};

const HEIGHT = 200;
const INK = colors.ink;

export function SignaturePad({ label, signer, value, onChange, error }: Props) {
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const strokesRef = useRef<Point[][]>([]);
  const origin = useRef({ x: 0, y: 0 });
  const size = useRef({ width: 600, height: HEIGHT });
  const lock = useScrollLock();
  const emit = useRef(onChange);
  emit.current = onChange;

  // Parent cleared the form → wipe the pad.
  useEffect(() => {
    if (!value && strokesRef.current.length) {
      strokesRef.current = [];
      setStrokes([]);
    }
  }, [value]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (e) => {
          lock(true);
          const { pageX, pageY, locationX, locationY } = e.nativeEvent;
          origin.current = { x: pageX - locationX, y: pageY - locationY };
          strokesRef.current = [...strokesRef.current, [{ x: locationX, y: locationY }]];
          setStrokes(strokesRef.current);
        },
        onPanResponderMove: (e) => {
          const { pageX, pageY } = e.nativeEvent;
          const p = {
            x: Math.max(0, Math.min(size.current.width, pageX - origin.current.x)),
            y: Math.max(0, Math.min(size.current.height, pageY - origin.current.y)),
          };
          const all = strokesRef.current.slice();
          const last = all[all.length - 1];
          const prev = last[last.length - 1];
          if (prev && Math.abs(prev.x - p.x) + Math.abs(prev.y - p.y) < 1.5) return;
          all[all.length - 1] = [...last, p];
          strokesRef.current = all;
          setStrokes(all);
        },
        onPanResponderRelease: () => finish(),
        onPanResponderTerminate: () => finish(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  function finish() {
    lock(false);
    emit.current(encodeSignature({ ...size.current, strokes: strokesRef.current }));
  }

  function clear() {
    strokesRef.current = [];
    setStrokes([]);
    onChange('');
  }

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    size.current = { width, height };
  }

  const signed = strokes.length > 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Label text={label} />
        <View style={styles.flex} />
        {signed ? (
          <Pressable onPress={clear} hitSlop={10} style={({ pressed }) => [styles.clear, pressed && { opacity: 0.6 }]}>
            <Icon name="refresh" size={18} color={colors.accent} />
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        ) : null}
      </View>
      <View
        style={[styles.pad, !!error && styles.padError]}
        onLayout={onLayout}
        {...pan.panHandlers}
      >
        <View pointerEvents="none" style={styles.guide}>
          <Text style={styles.x}>✕</Text>
          <View style={styles.line} />
        </View>
        {!signed ? (
          <View pointerEvents="none" style={styles.placeholder}>
            <Icon name="create-outline" size={22} color="rgba(10,26,47,0.35)" />
            <Text style={styles.placeholderText}>{signer ? `${signer}, sign here` : 'Sign here with your finger'}</Text>
          </View>
        ) : null}
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          {strokes.map((s, i) => (
            <Path
              key={i}
              d={strokeToPath(s)}
              stroke={INK}
              strokeWidth={3.2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  clear: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 4 },
  clearText: { color: colors.accent, fontWeight: '700', fontSize: 15 },
  pad: {
    height: HEIGHT,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  padError: { borderColor: colors.danger },
  guide: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 44,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  x: { color: 'rgba(10,26,47,0.35)', fontSize: 18, fontWeight: '700', marginBottom: -2 },
  line: { flex: 1, height: 2, backgroundColor: 'rgba(10,26,47,0.18)' },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 50,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  placeholderText: { color: 'rgba(10,26,47,0.4)', fontSize: 18, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 14, fontWeight: '600' },
});
