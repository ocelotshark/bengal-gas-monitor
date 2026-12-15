import { StyleSheet } from 'react-native';
import { colors } from './colors';

export const typography = {
  brand: {
    fontFamily: 'System',
    fontWeight: '800' as const,
    letterSpacing: 0.5,
  },
  title: {
    fontWeight: '700' as const,
    letterSpacing: 0.2,
  },
  body: {
    fontWeight: '500' as const,
  },
};

export const shared = StyleSheet.create({
  screenPad: {
    flex: 1,
    paddingHorizontal: 28,
    paddingVertical: 20,
  },
  glassCard: {
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: colors.inputBg,
    borderColor: colors.glassBorder,
    borderWidth: 1,
    borderRadius: 14,
    color: colors.text,
    fontSize: 17,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  helper: {
    color: colors.textDim,
    fontSize: 14,
    marginBottom: 12,
  },
});
