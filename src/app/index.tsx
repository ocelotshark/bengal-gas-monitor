import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckoutRow } from '@/components/CheckoutRow';
import { Icon, type IconName } from '@/components/Icon';
import { Background } from '@/components/Screen';
import { getStats, listOpen, type Stats } from '@/db/checkouts';
import { resetPreview } from '@/db/db';
import { getOverdueDays } from '@/db/prefs';
import type { Checkout } from '@/db/types';
import { addDays, fmtDate, today } from '@/lib/dates';
import { colors, radius } from '@/theme';

const WORDMARK = require('../../assets/bengal-wordmark.png');
const WORDMARK_RATIO = 1618 / 321;

export default function Home() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [open, setOpen] = useState<Checkout[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [overdueDays, setOverdueDays] = useState(7);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const days = await getOverdueDays();
        const t = today();
        const [o, s] = await Promise.all([listOpen(), getStats(t, addDays(t, -days))]);
        setOverdueDays(days);
        setOpen(o);
        setStats(s);
      })().catch(() => undefined);
    }, [])
  );

  return (
    <Background>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.top}>
            <Brand />
            <View style={styles.flex} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [styles.gear, pressed && styles.gearPressed]}
            >
              <Icon name="settings-outline" size={26} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={[styles.actions, !wide && styles.stack]}>
            <ActionTile
              primary
              icon="arrow-up-circle"
              title="Issue"
              text="Sign a monitor out to someone"
              onPress={() => router.push('/issue')}
            />
            <ActionTile
              icon="arrow-down-circle"
              title="Return"
              text="Check a monitor back in"
              onPress={() => router.push('/return')}
            />
          </View>

          <View style={styles.stats}>
            <Stat label="Out now" value={stats?.out} />
            <Stat
              label={`Out ${overdueDays}+ days`}
              value={stats?.overdue}
              tone={stats?.overdue ? colors.warning : undefined}
            />
            <Stat label="Issued today" value={stats?.issuedToday} />
            <Stat label="Returned today" value={stats?.returnedToday} />
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.section}>Out right now</Text>
            <View style={styles.flex} />
            <Pressable onPress={() => router.push('/logs')} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
              <Icon name="list" size={20} color={colors.accent} />
              <Text style={styles.linkText}>Full log & export</Text>
            </Pressable>
          </View>

          {open.length === 0 ? (
            <View style={styles.empty}>
              <Icon name="checkmark-done-circle-outline" size={40} color={colors.textDim} />
              <Text style={styles.emptyTitle}>Every monitor is in</Text>
              <Text style={styles.emptyText}>Monitors you issue will show up here until they’re returned.</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {open.map((c) => (
                <CheckoutRow
                  key={c.id}
                  item={c}
                  overdueDays={overdueDays}
                  onPress={() => router.push({ pathname: '/return', params: { asset: c.asset } })}
                />
              ))}
              <Text style={styles.tip}>Tap a monitor to return it.</Text>
            </View>
          )}
          <Text style={styles.date}>{fmtDate(today())}</Text>
          {Platform.OS === 'web' ? (
            <View style={styles.preview}>
              <Icon name="desktop-outline" size={18} color={colors.textMuted} />
              <Text style={styles.previewText}>
                Browser preview with made-up sample data, saved in this browser only. NFC and finger signing need the
                tablet app (sign with the mouse here).
              </Text>
              <Pressable onPress={resetPreview} style={({ pressed }) => [styles.previewBtn, pressed && { opacity: 0.6 }]}>
                <Text style={styles.linkText}>Reset sample data</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Background>
  );
}

function Brand() {
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);

  return (
    <View style={styles.brand}>
      <Image source={WORDMARK} accessibilityLabel="Bengal" resizeMode="contain" style={styles.wordmark} />
      <View style={styles.tagRow}>
        <Animated.View style={[styles.bar, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }]} />
        <Text style={styles.tag}>GAS MONITOR LOG</Text>
      </View>
    </View>
  );
}

function ActionTile({
  icon,
  title,
  text,
  primary,
  onPress,
}: {
  icon: IconName;
  title: string;
  text: string;
  primary?: boolean;
  onPress: () => void;
}) {
  const fg = primary ? '#1A0E03' : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        primary ? styles.tilePrimary : styles.tileSecondary,
        pressed && (primary ? styles.tilePrimaryPressed : styles.tileSecondaryPressed),
      ]}
    >
      <Icon name={icon} size={52} color={primary ? '#1A0E03' : colors.accent} />
      <View style={styles.flex}>
        <Text style={[styles.tileTitle, { color: fg }]}>{title}</Text>
        <Text style={[styles.tileText, { color: primary ? 'rgba(26,14,3,0.75)' : colors.textMuted }]}>{text}</Text>
      </View>
      <Icon name="chevron-forward" size={30} color={primary ? 'rgba(26,14,3,0.6)' : colors.textDim} />
    </Pressable>
  );
}

function Stat({ label, value, tone }: { label: string; value?: number; tone?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, tone ? { color: tone } : null]}>{value ?? '–'}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 28, gap: 22, maxWidth: 1280, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center' },
  brand: { gap: 8 },
  wordmark: { width: 230, height: 230 / WORDMARK_RATIO },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6 },
  bar: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.accent },
  tag: { color: colors.textMuted, fontSize: 14, fontWeight: '800', letterSpacing: 3 },
  gear: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gearPressed: { backgroundColor: colors.surfacePressed },
  actions: { flexDirection: 'row', gap: 18 },
  stack: { flexDirection: 'column' },
  tile: {
    flex: 1,
    minHeight: 150,
    borderRadius: radius.xl,
    padding: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  tilePrimary: { backgroundColor: colors.accent },
  tilePrimaryPressed: { backgroundColor: colors.accentPressed },
  tileSecondary: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  tileSecondaryPressed: { backgroundColor: colors.surfacePressed },
  tileTitle: { fontSize: 36, fontWeight: '900', letterSpacing: 0.5 },
  tileText: { fontSize: 17, fontWeight: '600', marginTop: 2 },
  stats: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 16,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { color: colors.text, fontSize: 32, fontWeight: '800' },
  statLabel: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  section: { color: colors.text, fontSize: 22, fontWeight: '800' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 },
  linkText: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  list: { gap: 10 },
  tip: { color: colors.textDim, fontSize: 14, textAlign: 'center', marginTop: 4 },
  empty: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 36,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  emptyTitle: { color: colors.text, fontSize: 19, fontWeight: '700' },
  emptyText: { color: colors.textMuted, fontSize: 15 },
  date: { color: colors.textDim, textAlign: 'center', fontSize: 13 },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewText: { color: colors.textMuted, fontSize: 14, flex: 1 },
  previewBtn: { padding: 8 },
});
