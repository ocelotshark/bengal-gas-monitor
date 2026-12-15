import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors } from '@/theme/colors';

const SECTIONS = [
  { key: 'asset', title: 'Assets', hint: 'Gas monitor asset numbers' },
  {
    key: 'issuer',
    title: 'RECEIVED BY',
    hint: 'Staff who hand out or take returns (Issue/Return RECEIVED BY)',
  },
  {
    key: 'receiver',
    title: 'ISSUED TO',
    hint: 'People who receive monitors and sign (Issue ISSUED TO)',
  },
  { key: 'project', title: 'Projects', hint: 'Optional project names' },
] as const;

export default function SettingsHome() {
  return (
    <GlassBackground>
      <View style={styles.content}>
        <ScreenHeader title="Settings" subtitle="Growing memory lists" />
        <GlassCard style={styles.card}>
          <Text style={styles.intro}>
            Manage autocomplete memory used on Issue and Return. New names typed during
            issue/return are saved automatically.
          </Text>
          {SECTIONS.map((section) => (
            <View key={section.key} style={styles.block}>
              <Text style={styles.title}>{section.title}</Text>
              <Text style={styles.hint}>{section.hint}</Text>
              <PrimaryButton
                label={`Manage ${section.title}`}
                variant="glass"
                onPress={() => router.push(`/settings/${section.key}`)}
              />
            </View>
          ))}
        </GlassCard>
      </View>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingVertical: 16,
  },
  card: {
    gap: 18,
  },
  intro: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  block: {
    gap: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.glassBorder,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  hint: {
    color: colors.textDim,
    fontSize: 13,
  },
});
