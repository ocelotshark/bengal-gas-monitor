import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInput } from 'react-native';
import { colors, radius } from '@/theme';
import { Field, type FieldProps } from './Field';
import { Icon } from './Icon';

type Props = Omit<FieldProps, 'value' | 'onChangeText' | 'below'> & {
  value: string;
  onChangeText: (v: string) => void;
  /** Ordered most-likely first. */
  options: string[];
  onPick?: (v: string) => void;
  max?: number;
};

/**
 * Text field with a suggestion list from the saved lists. Typing a name that isn't
 * on the list is fine — it gets added when the form is saved.
 */
export function Combo({ value, onChangeText, options, onPick, max = 6, onFocus, onBlur, ...field }: Props) {
  const [focused, setFocused] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ref = useRef<ComponentRef<typeof TextInput>>(null);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    const list = q
      ? options
          .filter((o) => o.toLowerCase().includes(q))
          .sort((a, b) => Number(!a.toLowerCase().startsWith(q)) - Number(!b.toLowerCase().startsWith(q)))
      : options;
    return list.filter((o) => o.toLowerCase() !== q).slice(0, max);
  }, [value, options, max]);

  const isNew = value.trim().length > 0 && !options.some((o) => o.toLowerCase() === value.trim().toLowerCase());

  function pick(v: string) {
    if (blurTimer.current) clearTimeout(blurTimer.current);
    onChangeText(v);
    onPick?.(v);
    setFocused(false);
    ref.current?.blur();
  }

  const open = focused && matches.length > 0;

  return (
    <Field
      ref={ref}
      {...field}
      value={value}
      onChangeText={onChangeText}
      autoCorrect={false}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        // Let a tap on a suggestion land before the list closes.
        blurTimer.current = setTimeout(() => setFocused(false), 180);
        onBlur?.(e);
      }}
      hint={field.error ? undefined : isNew && !focused ? 'New — will be saved to the list' : field.hint}
      below={
        open ? (
          <View style={styles.list}>
            {matches.map((m) => (
              <Pressable
                key={m}
                onPress={() => pick(m)}
                style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
              >
                <Icon name="time-outline" size={18} color={colors.textDim} />
                <Text style={styles.itemText} numberOfLines={1}>
                  {m}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  itemPressed: { backgroundColor: colors.surfacePressed },
  itemText: { color: colors.text, fontSize: 17, flex: 1 },
});
