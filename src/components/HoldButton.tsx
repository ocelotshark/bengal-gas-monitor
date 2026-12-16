import { useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/theme';

/** A button that only fires after being held down for `ms`. A bar fills while held. */
export function HoldButton({ label, hint, ms = 3000, onDone }: { label: string; hint?: string; ms?: number; onDone: () => void }) {
  const progress = useRef(new Animated.Value(0)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);

  function start() {
    anim.current?.stop();
    anim.current = Animated.timing(progress, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => {
      if (!finished) return;
      progress.setValue(0);
      onDone();
    });
  }

  function cancel() {
    anim.current?.stop();
    Animated.timing(progress, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        onPressIn={start}
        onPressOut={cancel}
        style={styles.btn}
      >
        <Animated.View
          style={[styles.fill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
        />
        <Text style={styles.label}>{label}</Text>
      </Pressable>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  btn: {
    width: 120,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.accent },
  label: { color: colors.text, fontSize: 20, fontWeight: '900', letterSpacing: 2 },
  hint: { color: colors.textDim, fontSize: 12 },
});
