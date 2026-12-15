import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, TOUCH } from '@/theme';
import { Icon } from './Icon';
import { ScrollLockContext } from './ScrollLock';

type Props = {
  title?: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  children: ReactNode;
};

export function Background({ children }: { children: ReactNode }) {
  return (
    <LinearGradient colors={[colors.bg, colors.bgDeep]} style={StyleSheet.absoluteFill}>
      {children}
    </LinearGradient>
  );
}

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function Screen({ title, subtitle, back = true, right, footer, scroll = true, children }: Props) {
  const [locked, setLocked] = useState(false);
  const body = scroll ? (
    <ScrollView
      scrollEnabled={!locked}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.scroll, styles.flex]}>{children}</View>
  );

  return (
    <Background>
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right', 'bottom']}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {title ? (
            <View style={styles.header}>
              {back ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  onPress={goBack}
                  hitSlop={8}
                  style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
                >
                  <Icon name="chevron-back" size={28} />
                </Pressable>
              ) : null}
              <View style={styles.titles}>
                <Text style={styles.title} numberOfLines={1}>
                  {title}
                </Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
              {right}
            </View>
          ) : null}
          <ScrollLockContext.Provider value={setLocked}>{body}</ScrollLockContext.Provider>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Background>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  back: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backPressed: { backgroundColor: colors.surfacePressed },
  titles: { flex: 1 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800' },
  subtitle: { color: colors.textMuted, fontSize: 15, marginTop: 2 },
  scroll: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32, width: '100%', maxWidth: 1280, alignSelf: 'center' },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: 'rgba(6,17,31,0.92)',
  },
});
