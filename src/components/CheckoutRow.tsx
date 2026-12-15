import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Checkout } from '@/db/types';
import { fmtAge, fmtDate, daysBetween, today } from '@/lib/dates';
import { colors, radius } from '@/theme';
import { Icon } from './Icon';

type Props = {
  item: Checkout;
  onPress?: () => void;
  overdueDays?: number;
  selected?: boolean;
  selecting?: boolean;
  compact?: boolean;
};

export function StatusPill({ item, overdueDays }: { item: Checkout; overdueDays?: number }) {
  let label = 'Out';
  let fg = colors.accent;
  let bg = colors.accentSoft;
  if (item.returned_on) {
    if (item.damaged) {
      label = 'Damaged';
      fg = colors.danger;
      bg = colors.dangerSoft;
    } else {
      label = 'Returned';
      fg = colors.success;
      bg = colors.successSoft;
    }
  } else if (overdueDays && daysBetween(item.issued_on, today()) >= overdueDays) {
    label = 'Overdue';
    fg = colors.warning;
    bg = colors.warningSoft;
  }
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function CheckoutRow({ item, onPress, overdueDays, selected, selecting, compact }: Props) {
  const out = !item.returned_on;
  const sub = [item.location, item.job_number && `Job ${item.job_number}`, item.project].filter(Boolean).join('  ·  ');
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, compact && styles.compact, selected && styles.selected, pressed && styles.pressed]}
    >
      {selecting ? (
        <View style={[styles.check, selected && styles.checkOn]}>
          {selected ? <Icon name="checkmark" size={18} color="#1A0E03" /> : null}
        </View>
      ) : null}
      <View style={styles.asset}>
        <Text style={styles.assetLabel}>ASSET</Text>
        <Text style={styles.assetNum} numberOfLines={1} adjustsFontSizeToFit>
          {item.asset}
        </Text>
      </View>
      <View style={styles.body}>
        <View style={styles.line}>
          <Text style={styles.name} numberOfLines={1}>
            {item.issued_to}
          </Text>
          <StatusPill item={item} overdueDays={overdueDays} />
        </View>
        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>
        {!compact ? (
          <Text style={styles.meta} numberOfLines={1}>
            {out
              ? `Issued ${fmtDate(item.issued_on)} by ${item.issued_by}`
              : `${fmtDate(item.issued_on)} → ${fmtDate(item.returned_on)}  ·  received by ${item.received_by}`}
          </Text>
        ) : null}
      </View>
      {out ? (
        <View style={styles.age}>
          <Text style={styles.ageNum}>{fmtAge(item.issued_on)}</Text>
          <Text style={styles.ageLabel}>out</Text>
        </View>
      ) : null}
      {onPress && !selecting ? <Icon name="chevron-forward" size={20} color={colors.textDim} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compact: { paddingVertical: 10 },
  selected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  pressed: { backgroundColor: colors.surfacePressed },
  check: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  asset: {
    width: 96,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.bgDeep,
    alignItems: 'center',
  },
  assetLabel: { color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  assetNum: { color: colors.text, fontSize: 22, fontWeight: '800' },
  body: { flex: 1, gap: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { color: colors.text, fontSize: 18, fontWeight: '700', flexShrink: 1 },
  sub: { color: colors.textMuted, fontSize: 15 },
  meta: { color: colors.textDim, fontSize: 13 },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  pillText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
  age: { alignItems: 'flex-end', minWidth: 64 },
  ageNum: { color: colors.text, fontSize: 16, fontWeight: '700' },
  ageLabel: { color: colors.textDim, fontSize: 12 },
});
