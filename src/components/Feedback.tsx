import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '@/theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

type ConfirmOpts = {
  title: string;
  message?: string;
  confirm?: string;
  cancel?: string | null;
  destructive?: boolean;
  icon?: IconName;
};

type Toast = { message: string; tone: 'success' | 'error' | 'info'; key: number };

type Ctx = {
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
  alert: (title: string, message?: string) => Promise<void>;
  toast: (message: string, tone?: Toast['tone']) => void;
};

const FeedbackContext = createContext<Ctx | null>(null);

export function useFeedback(): Ctx {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('FeedbackProvider missing');
  return ctx;
}

/** In-app dialogs and toasts — consistent look on tablet and in the browser preview. */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const [toastState, setToast] = useState<Toast | null>(null);

  const confirm = useCallback(
    (opts: ConfirmOpts) => new Promise<boolean>((resolve) => setDialog({ ...opts, resolve })),
    []
  );
  const alert = useCallback(
    async (title: string, message?: string) => {
      await confirm({ title, message, confirm: 'OK', cancel: null, icon: 'alert-circle' });
    },
    [confirm]
  );
  const toast = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    setToast({ message, tone, key: Date.now() });
  }, []);

  const close = (v: boolean) => {
    dialog?.resolve(v);
    setDialog(null);
  };

  return (
    <FeedbackContext.Provider value={{ confirm, alert, toast }}>
      {children}
      <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => close(false)}>
        <Pressable style={styles.backdrop} onPress={() => dialog?.cancel !== null && close(false)}>
          <Pressable style={styles.dialog} onPress={() => undefined}>
            {dialog?.icon ? (
              <View style={[styles.iconWrap, dialog.destructive && styles.iconDanger]}>
                <Icon name={dialog.icon} size={28} color={dialog.destructive ? colors.danger : colors.accent} />
              </View>
            ) : null}
            <Text style={styles.title}>{dialog?.title}</Text>
            {dialog?.message ? <Text style={styles.message}>{dialog.message}</Text> : null}
            <View style={styles.actions}>
              {dialog?.cancel !== null ? (
                <Button label={dialog?.cancel ?? 'Cancel'} variant="secondary" onPress={() => close(false)} style={styles.flex} />
              ) : null}
              <Button
                label={dialog?.confirm ?? 'OK'}
                variant={dialog?.destructive ? 'danger' : 'primary'}
                onPress={() => close(true)}
                style={styles.flex}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      {toastState ? <ToastView toast={toastState} onDone={() => setToast(null)} /> : null}
    </FeedbackContext.Provider>
  );
}

function ToastView({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const anim = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  useEffect(() => {
    anim.setValue(0);
    const seq = Animated.sequence([
      Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(toast.tone === 'error' ? 4200 : 2800),
      Animated.timing(anim, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]);
    seq.start(({ finished }) => finished && onDone());
    return () => seq.stop();
  }, [toast.key, anim, onDone, toast.tone]);

  const tone = {
    success: { icon: 'checkmark-circle' as const, color: colors.success },
    error: { icon: 'alert-circle' as const, color: colors.danger },
    info: { icon: 'information-circle' as const, color: colors.accent },
  }[toast.tone];

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        { top: insets.top + 16 },
        { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] },
      ]}
    >
      <Icon name={tone.icon} color={tone.color} size={26} />
      <Text style={styles.toastText}>{toast.message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 28,
    gap: 12,
  },
  iconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  iconDanger: { backgroundColor: colors.dangerSoft },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  message: { color: colors.textMuted, fontSize: 17, lineHeight: 24 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: 640,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 22,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  toastText: { color: colors.text, fontSize: 17, fontWeight: '600', flexShrink: 1 },
});
