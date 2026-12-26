import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type PressableProps,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTranslate } from './language';

export const dark = {
  bg: '#090B0F',
  surface: '#15191F',
  raised: '#20252D',
  line: '#303640',
  input: '#101318',
  ink: '#F4F6FA',
  muted: '#ACB5C2',
  accent: '#C2FA54',
  accentInk: '#142005',
  signal: '#C2FA54',
  tinted: '#25321A',
  focus: '#9BBFFF',
  danger: '#FF9D96',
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
  accent: '#C2FA54',
  accentInk: '#142005',
  signal: '#3E6400',
  tinted: '#E3F3CD',
  focus: '#174CB6',
  danger: '#A02B32',
  chart: '#536B82',
};
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { control: 14, card: 22, round: 50 };
export const typography = {
  label: { fontWeight: '700', fontSize: 11, letterSpacing: 1.45 },
  title: { fontWeight: '900', fontSize: 30, letterSpacing: -0.9 },
  h: { fontWeight: '700', fontSize: 20, letterSpacing: -0.35 },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 14, lineHeight: 20 },
  action: { fontWeight: '700', fontSize: 15, textAlign: 'center', flexShrink: 1 },
  metric: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;
export const Viewport = React.createContext<{ width: number; height: number } | null>(null);
export function useViewport() {
  const win = useWindowDimensions(),
    measured = React.useContext(Viewport);
  return { ...win, ...measured };
}
export function useLayout() {
  const { width, height, fontScale } = useViewport();
  const rail = width >= 720 || (width > height && width >= 540);
  const content = width - (rail ? 88 : 0);
  const pad = content < 370 ? 12 : content > 600 ? 24 : 16;
  return {
    rail,
    compact: height < 510 && rail,
    wide: content >= 620,
    small: content / fontScale < 350,
    page: {
      width: '100%' as const,
      maxWidth: 820,
      alignSelf: 'center' as const,
      padding: pad,
      gap: 16,
      paddingBottom: 44,
    },
  };
}
export function useReducedMotion() {
  const [reduced, set] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(set);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => sub.remove();
  }, []);
  return reduced;
}
type Palette = typeof dark;
type Icon = React.ComponentProps<typeof Feather>['name'];
export function Target({ style, onFocus, onBlur, ...props }: PressableProps) {
  const [focused, set] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onFocus={(e) => {
        set(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        set(false);
        onBlur?.(e);
      }}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        state.pressed && { opacity: 0.68 },
        focused && {
          borderColor: '#6695FF',
          borderWidth: 2,
          outlineWidth: 2,
          outlineColor: '#6695FF',
          outlineOffset: -2,
        },
      ]}
    />
  );
}
export function Action({
  title,
  icon,
  onPress,
  c,
  primary = false,
  selected,
  disabled,
  compact = false,
}: {
  title: string;
  icon?: Icon;
  onPress: () => void;
  c: Palette;
  primary?: boolean;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const tr = useTranslate();
  const color = disabled ? c.muted : primary ? c.accentInk : selected ? c.signal : c.ink;
  return (
    <Target
      disabled={disabled}
      onPress={onPress}
      accessibilityState={{ selected, disabled: !!disabled }}
      style={{
        minHeight: compact ? 44 : 48,
        maxWidth: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: compact ? 13 : 17,
        paddingVertical: 10,
        borderWidth: 1,
        borderRadius: compact ? radius.control : 17,
        backgroundColor: disabled ? c.surface : primary ? c.accent : selected ? c.tinted : c.raised,
        borderColor: disabled ? c.line : primary ? c.accent : selected ? c.signal : c.line,
        opacity: disabled ? 0.68 : 1,
      }}
    >
      {icon && <Feather name={icon} color={color} size={18} />}
      <Text style={[typography.action, { color, fontSize: compact ? 14 : 15 }]}>{tr(title)}</Text>
    </Target>
  );
}
export function Input({ c, style, onFocus, onBlur, ...props }: TextInputProps & { c: Palette }) {
  const tr = useTranslate(),
    [active, set] = useState(false);
  return (
    <TextInput
      {...props}
      placeholder={tr(props.placeholder) as string | undefined}
      accessibilityLabel={tr(props.accessibilityLabel ?? props.placeholder) as string | undefined}
      onFocus={(e) => {
        set(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        set(false);
        onBlur?.(e);
      }}
      placeholderTextColor={c.muted}
      selectionColor={c.focus}
      cursorColor={c.signal}
      style={[
        {
          backgroundColor: c.input,
          borderWidth: 1,
          borderColor: c.line,
          borderRadius: radius.control,
          minHeight: 48,
          paddingHorizontal: 14,
          paddingVertical: 11,
          color: c.ink,
          fontSize: 16,
        },
        style,
        active && { borderColor: c.focus },
      ]}
    />
  );
}
export function Surface({ children, c }: { children: React.ReactNode; c: Palette }) {
  return (
    <View
      style={{
        padding: space.lg,
        gap: space.md,
        borderRadius: radius.card,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.line,
      }}
    >
      {children}
    </View>
  );
}
export function IconKey({
  c,
  name,
  label,
  onPress,
  disabled,
  selected,
}: {
  c: Palette;
  name: Icon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  const tr = useTranslate();
  return (
    <Target
      accessibilityLabel={tr(label)}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: 44,
        minWidth: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.control,
        backgroundColor: selected ? c.tinted : c.surface,
        opacity: disabled ? 0.35 : 1,
      }}
    >
      <Feather name={name} color={selected ? c.signal : c.ink} size={20} />
    </Target>
  );
}
export function Progress({
  value,
  max,
  label,
  c,
}: {
  value: number;
  max: number;
  label: string;
  c: Palette;
}) {
  const fraction = Math.max(0, Math.min(1, value / Math.max(1, max)));
  return (
    <View
      accessibilityRole="progressbar"
      accessible
      accessibilityLabel={label}
      accessibilityValue={{ now: Math.round(fraction * 100), min: 0, max: 100 }}
      style={{ height: 6, borderRadius: 4, backgroundColor: c.line, overflow: 'hidden' }}
    >
      <View
        style={{
          height: 6,
          borderRadius: 4,
          backgroundColor: c.signal,
          width: (fraction * 100 + '%') as `${number}%`,
        }}
      />
    </View>
  );
}
