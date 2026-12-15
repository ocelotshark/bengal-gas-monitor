import { Platform } from 'react-native';

export const colors = {
  bg: '#0A1A2F',
  bgDeep: '#06111F',
  surface: '#112640',
  surfaceRaised: '#173052',
  surfacePressed: '#1D3A60',
  border: 'rgba(255,255,255,0.10)',
  borderStrong: 'rgba(255,255,255,0.22)',

  text: '#F4F7FB',
  textMuted: '#A9B8CC',
  textDim: '#6F829C',

  accent: '#F78429',
  accentPressed: '#DD6E17',
  accentSoft: 'rgba(247,132,41,0.14)',
  accentLine: 'rgba(247,132,41,0.55)',

  danger: '#FF6B6B',
  dangerSoft: 'rgba(255,107,107,0.14)',
  success: '#3DD68C',
  successSoft: 'rgba(61,214,140,0.14)',
  warning: '#FFC145',
  warningSoft: 'rgba(255,193,69,0.14)',

  paper: '#FFFFFF',
  ink: '#0A1A2F',
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28 };

export const space = (n: number) => n * 4;

export const font = {
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
};

/** Minimum touch target — this is used on a job site, often with gloves. */
export const TOUCH = 56;
