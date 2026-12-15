import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { decodeSignature, strokeToPath } from '@/lib/signature';
import { colors, radius } from '@/theme';

export function SignatureView({ value, height = 120 }: { value: string | null; height?: number }) {
  const sig = decodeSignature(value);
  if (!sig) {
    return (
      <View style={[styles.box, styles.empty, { height }]}>
        <Text style={styles.emptyText}>No signature</Text>
      </View>
    );
  }
  return (
    <View style={[styles.box, { height }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${sig.width} ${sig.height}`} preserveAspectRatio="xMidYMid meet">
        {sig.strokes.map((s, i) => (
          <Path key={i} d={strokeToPath(s)} stroke={colors.ink} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.paper, borderRadius: radius.md, overflow: 'hidden' },
  empty: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep, borderWidth: 1, borderColor: colors.border },
  emptyText: { color: colors.textDim },
});
