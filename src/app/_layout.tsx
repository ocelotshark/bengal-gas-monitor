import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { FeedbackProvider } from '@/components/Feedback';
import { getDb } from '@/db/db';
import { colors } from '@/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts(Ionicons.font);
  const [db, setDb] = useState<'loading' | 'ready' | string>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    getDb()
      .then(() => live && setDb('ready'))
      .catch((e) => live && setDb(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [attempt]);

  let content;
  if (db !== 'ready' && db !== 'loading') {
    content = (
      <View style={styles.center}>
        <Text style={styles.errTitle}>Couldn’t open the log</Text>
        <Text style={styles.errText}>{db}</Text>
        <Button label="Try again" onPress={() => { setDb('loading'); setAttempt((n) => n + 1); }} />
      </View>
    );
  } else if (db === 'loading' || !fontsLoaded) {
    content = (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  } else {
    content = (
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <FeedbackProvider>
        <StatusBar style="light" />
        {content}
      </FeedbackProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32, backgroundColor: colors.bg },
  errTitle: { color: colors.text, fontSize: 22, fontWeight: '800' },
  errText: { color: colors.textMuted, fontSize: 15, textAlign: 'center', maxWidth: 520 },
});
