import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, TOUCH } from '@/theme';
import { addDays, fmtShort, fromYmd, monthLabel, toYmd, today } from '@/lib/dates';
import { Label } from './Field';
import { Icon } from './Icon';
import { Button } from './Button';

type Props = {
  label: string;
  value: string;
  onChange: (ymd: string) => void;
  min?: string;
  error?: string | null;
};

/** Big tap-friendly date picker. Defaults to today; future dates are blocked. */
export function DateField({ label, value, onChange, min, error }: Props) {
  const [open, setOpen] = useState(false);
  const t = today();
  const isToday = value === t;
  const rel = isToday ? 'Today' : value === addDays(t, -1) ? 'Yesterday' : null;

  return (
    <View style={styles.wrap}>
      <Label text={label} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${fmtShort(value)}. Change date`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, !!error && styles.fieldError, pressed && styles.pressed]}
      >
        <Icon name="calendar-outline" color={colors.accent} />
        <Text style={styles.value}>{fmtShort(value)}</Text>
        {rel ? <Text style={styles.rel}>{rel}</Text> : null}
        <View style={styles.flex} />
        <Text style={styles.change}>Change</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <CalendarModal
        visible={open}
        value={value}
        min={min}
        onClose={() => setOpen(false)}
        onPick={(d) => {
          onChange(d);
          setOpen(false);
        }}
      />
    </View>
  );
}

function CalendarModal({
  visible,
  value,
  min,
  onClose,
  onPick,
}: {
  visible: boolean;
  value: string;
  min?: string;
  onClose: () => void;
  onPick: (ymd: string) => void;
}) {
  const start = fromYmd(value);
  const [ym, setYm] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const t = today();

  const first = new Date(ym.y, ym.m, 1);
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (string | null)[] = Array(first.getDay()).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toYmd(new Date(ym.y, ym.m, d)));
  while (cells.length % 7) cells.push(null);

  const shift = (n: number) =>
    setYm(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  const canNext = toYmd(new Date(ym.y, ym.m + 1, 1)) <= t;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} onShow={() => setYm({ y: start.getFullYear(), m: start.getMonth() })}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.monthRow}>
            <Pressable onPress={() => shift(-1)} style={styles.nav} accessibilityLabel="Previous month">
              <Icon name="chevron-back" />
            </Pressable>
            <Text style={styles.month}>{monthLabel(ym.y, ym.m)}</Text>
            <Pressable
              onPress={() => canNext && shift(1)}
              style={[styles.nav, !canNext && styles.navOff]}
              accessibilityLabel="Next month"
            >
              <Icon name="chevron-forward" />
            </Pressable>
          </View>
          <View style={styles.grid}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <Text key={i} style={styles.dow}>
                {d}
              </Text>
            ))}
            {cells.map((c, i) => {
              if (!c) return <View key={i} style={styles.cell} />;
              const disabled = c > t || (min ? c < min : false);
              const selected = c === value;
              return (
                <Pressable
                  key={i}
                  disabled={disabled}
                  onPress={() => onPick(c)}
                  style={({ pressed }) => [
                    styles.cell,
                    styles.day,
                    c === t && styles.todayCell,
                    selected && styles.selected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.dayText, disabled && styles.dayOff, selected && styles.selectedText]}>
                    {Number(c.slice(8))}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.actions}>
            <Button label="Cancel" variant="secondary" onPress={onClose} style={styles.flex} />
            <Button label="Today" icon="today-outline" onPress={() => onPick(t)} style={styles.flex} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  flex: { flex: 1 },
  field: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgDeep,
  },
  fieldError: { borderColor: colors.danger },
  pressed: { opacity: 0.7 },
  value: { color: colors.text, fontSize: 18, fontWeight: '600' },
  rel: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  change: { color: colors.accent, fontWeight: '700', fontSize: 15 },
  error: { color: colors.danger, fontSize: 14, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 20,
    gap: 16,
  },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { color: colors.text, fontSize: 20, fontWeight: '800' },
  nav: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  navOff: { opacity: 0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dow: { width: `${100 / 7}%`, textAlign: 'center', color: colors.textDim, fontWeight: '700', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 3 },
  day: { alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  todayCell: { borderWidth: 1, borderColor: colors.accentLine },
  selected: { backgroundColor: colors.accent },
  dayText: { color: colors.text, fontSize: 17, fontWeight: '600' },
  dayOff: { color: colors.textDim, opacity: 0.4 },
  selectedText: { color: '#1A0E03', fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 12 },
});
