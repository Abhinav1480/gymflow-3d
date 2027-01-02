import type { TextStyle } from 'react-native';
export const dark = {
  bg: '#090A0E',
  surface: '#14171F',
  raised: '#1E222C',
  line: '#303640',
  input: '#101318',
  ink: '#F5F7FA',
  muted: '#98A0AE',
  accent: '#C1FA52',
  accentInk: '#142005',
  signal: '#C1FA52',
  tinted: '#25321A',
  focus: '#9BBFFF',
  danger: '#FF5D5D',
  secondary: '#62C8F2',
  chart: '#8398AD',
};
export const bright: typeof dark = {
  bg: '#F2F5F7',
  surface: '#FFFFFF',
  raised: '#EEF1F4',
  line: '#CED5DF',
  input: '#F8FAFC',
  ink: '#131921',
  muted: '#505F6E',
  accent: '#C1FA52',
  accentInk: '#142005',
  signal: '#3E6400',
  tinted: '#E3F3CD',
  focus: '#174CB6',
  danger: '#A02B32',
  secondary: '#127192',
  chart: '#536B82',
};
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { control: 16, card: 16, hero: 24, round: 999 };
export const typography = {
  label: { fontWeight: '700', fontSize: 11, letterSpacing: 1.45 },
  title: {
    fontFamily: 'BarlowExtra',
    fontSize: 36,
    letterSpacing: -0.45,
    fontVariant: ['tabular-nums'],
  },
  h: { fontWeight: '700', fontSize: 20, letterSpacing: -0.35 },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 14, lineHeight: 20 },
  action: { fontWeight: '700', fontSize: 15, textAlign: 'center', flexShrink: 1 },
  metric: {
    fontSize: 34,
    fontFamily: 'BarlowBold',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, TextStyle>;

export const motion = {
  snappy: { damping: 18, stiffness: 260 },
  smooth: { damping: 20, stiffness: 140 },
  draw: 700,
};

export const ink = {
  ...dark,
  stage: '#0B0D12',
  scrim: '#000A',
  shade: '#090A0EED',
  mist: '#090A0E38',
  silhouette: '#202B15',
  mellow: '#91A477',
  soft: '#EAFFD0',
  ghost: '#707C6B',
};
