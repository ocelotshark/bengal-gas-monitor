import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import { HoldButton } from '@/components/HoldButton';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { listCounts } from '@/db/lists';
import { DEFAULT_OVERDUE_DAYS, getOverdueDays, setPref } from '@/db/prefs';
import type { ListKind } from '@/db/types';
import { LIST_META, LIST_ORDER } from '@/lib/lists';
import { colors, radius } from '@/theme';

export default function SettingsScreen() {
  const [counts, setCounts] = useState<Record<ListKind, number> | null>(null);
  const [overdue, setOverdue] = useState(DEFAULT_OVERDUE_DAYS);

  useFocusEffect(
    useCallback(() => {
      listCounts().then(setCounts).catch(() => undefined);
      getOverdueDays().then(setOverdue).catch(() => undefined);
    }, [])
  );

  function changeOverdue(n: number) {
    const v = Math.max(1, Math.min(60, n));
    setOverdue(v);
    setPref('overdueDays', String(v)).catch(() => undefined);
  }

  return (
    <Screen title="Settings">
      <View style={styles.wrap}>
        <Card title="Saved lists" icon="list-outline">
          <Text style={styles.intro}>
            These fill the suggestions on the Issue and Return forms. New names are added automatically when a form is
            saved — use this to fix typos, merge duplicates, or remove people who’ve left.
          </Text>
          <View style={styles.lists}>
            {LIST_ORDER.map((k) => {
              const m = LIST_META[k];
              return (
                <Pressable
                  key={k}
                  onPress={() => router.push(`/settings/${k}`)}
                  style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                >
                  <View style={styles.itemIcon}>
                    <Icon name={m.icon} color={colors.accent} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.itemTitle}>{m.title}</Text>
                    <Text style={styles.itemText}>{m.text}</Text>
                  </View>
                  <Text style={styles.itemCount}>{counts ? counts[k] : ''}</Text>
                  <Icon name="chevron-forward" color={colors.textDim} />
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card title="Overdue warning" icon="alarm-outline">
          <View style={styles.stepRow}>
            <Text style={[styles.intro, styles.flex]}>
              Flag a monitor as overdue once it’s been out this many days.
            </Text>
            <View style={styles.stepper}>
              <StepBtn icon="remove" onPress={() => changeOverdue(overdue - 1)} />
              <Text style={styles.stepValue}>{overdue}</Text>
              <StepBtn icon="add" onPress={() => changeOverdue(overdue + 1)} />
            </View>
          </View>
        </Card>

        <Card title="About" icon="information-circle-outline">
          <Text style={styles.intro}>
            Everything is stored on this tablet only and works without internet. Export the log regularly (Log → Export)
            to keep a copy somewhere safe — uninstalling the app erases its data.
          </Text>
          <Text style={styles.version}>Bengal Gas Monitor Log · version {Constants.expoConfig?.version ?? '1.0.0'}</Text>
        </Card>

        <HoldButton label="TJ" hint="Hold for 3 seconds" onDone={() => router.push('/tj')} />
      </View>
    </Screen>
  );
}

function StepBtn({ icon, onPress }: { icon: 'add' | 'remove'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.stepBtn, pressed && styles.itemPressed]}>
      <Icon name={icon} size={26} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { gap: 20, maxWidth: 860, width: '100%', alignSelf: 'center' },
  intro: { color: colors.textMuted, fontSize: 16, lineHeight: 23 },
  lists: { gap: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
  },
  itemPressed: { backgroundColor: colors.surfacePressed },
  itemIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  itemText: { color: colors.textMuted, fontSize: 14 },
  itemCount: { color: colors.textMuted, fontSize: 17, fontWeight: '700', minWidth: 30, textAlign: 'right' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bgDeep, borderRadius: radius.md, padding: 4 },
  stepBtn: { width: 52, height: 52, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  stepValue: { color: colors.text, fontSize: 24, fontWeight: '800', minWidth: 48, textAlign: 'center' },
  version: { color: colors.textDim, fontSize: 13 },
});
