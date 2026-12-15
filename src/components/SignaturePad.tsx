import { useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme/colors';
import { PrimaryButton } from './PrimaryButton';

type Point = { x: number; y: number };

type Props = {
  label?: string;
  value: string;
  onChange: (dataUrl: string) => void;
};

function pointsToPath(points: Point[]): string {
  if (!points.length) return '';
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

function toBase64(value: string): string {
  if (typeof btoa === 'function') {
    return btoa(unescape(encodeURIComponent(value)));
  }
  // Minimal UTF-8 → base64 fallback for Hermes without btoa
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const utf8 = unescape(encodeURIComponent(value));
  let output = '';
  for (let i = 0; i < utf8.length; i += 3) {
    const c1 = utf8.charCodeAt(i);
    const c2 = utf8.charCodeAt(i + 1);
    const c3 = utf8.charCodeAt(i + 2);
    const e1 = c1 >> 2;
    const e2 = ((c1 & 3) << 4) | (c2 >> 4);
    const e3 = Number.isNaN(c2) ? 64 : ((c2 & 15) << 2) | (c3 >> 6);
    const e4 = Number.isNaN(c3) ? 64 : c3 & 63;
    output +=
      chars.charAt(e1) +
      chars.charAt(e2) +
      (e3 === 64 ? '=' : chars.charAt(e3)) +
      (e4 === 64 ? '=' : chars.charAt(e4));
  }
  return output;
}

export function SignaturePad({ label = 'Signature', value, onChange }: Props) {
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [size, setSize] = useState({ width: 600, height: 180 });
  const strokesRef = useRef<Point[][]>([]);
  const current = useRef<Point[]>([]);

  function commit(all: Point[][]) {
    strokesRef.current = all;
    setStrokes(all);
    const paths = all.map(pointsToPath).filter(Boolean);
    if (!paths.length) {
      onChange('');
      return;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}"><rect width="100%" height="100%" fill="white"/>${paths
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="#10233A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
      )
      .join('')}</svg>`;
    onChange(`data:image/svg+xml;base64,${toBase64(svg)}`);
  }

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          current.current = [{ x: locationX, y: locationY }];
          commit([...strokesRef.current, current.current]);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          current.current = [...current.current, { x: locationX, y: locationY }];
          const next = [...strokesRef.current];
          next[next.length - 1] = current.current;
          commit(next);
        },
        onPanResponderRelease: () => {
          commit(strokesRef.current);
        },
      }),
    [size, onChange]
  );

  function clear() {
    commit([]);
  }

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <PrimaryButton label="Clear" onPress={clear} variant="glass" style={styles.clearBtn} />
      </View>
      <View style={styles.pad} onLayout={onLayout} {...pan.panHandlers}>
        <Svg width="100%" height="100%">
          {strokes.map((stroke, idx) => (
            <Path
              key={idx}
              d={pointsToPath(stroke)}
              stroke={colors.navy}
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
        {!value && strokes.length === 0 ? (
          <Text style={styles.placeholder}>Sign with finger</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  clearBtn: {
    minHeight: 36,
    borderRadius: 12,
  },
  pad: {
    height: 180,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    overflow: 'hidden',
  },
  placeholder: {
    position: 'absolute',
    alignSelf: 'center',
    top: '42%',
    color: 'rgba(16,35,58,0.35)',
    fontSize: 16,
    fontWeight: '600',
  },
});
