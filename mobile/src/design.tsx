import { ink } from './theme';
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

import { dark, space, radius, typography, motion } from './theme';
export { dark, bright, space, radius, typography } from './theme';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { LiveTrace, useMotionOff } from './LiveTrace';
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
const AnimatedPress = Animated.createAnimatedComponent(Pressable);
export function Target({ style, onFocus, onBlur, ...props }: PressableProps) {
  const quiet = useMotionOff();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const [pressed, press] = useState(false);
  const [focused, set] = useState(false);
  return (
    <AnimatedPress
      accessibilityRole="button"
      {...props}
      onPressIn={(e) => {
        press(true);
        scale.value = quiet ? 1 : withSpring(0.97, motion.snappy);
        props.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        press(false);
        scale.value = quiet ? 1 : withSpring(1, motion.snappy);
        props.onPressOut?.(e);
      }}
      onFocus={(e) => {
        set(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        set(false);
        onBlur?.(e);
      }}
      style={[
        typeof style === 'function' ? style({ pressed }) : style,
        animated,
        pressed && { opacity: 0.78 },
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
        minHeight: 48,
        maxWidth: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: compact ? 13 : 17,
        paddingVertical: 10,
        borderWidth: 1,
        borderRadius: compact ? radius.round : radius.control,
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
        minHeight: 48,
        minWidth: 48,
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
    <LiveTrace label={label} fraction={fraction} height={12} track={c.line} color={c.signal} />
  );
}

export function Skeleton({ c }: { c: Palette }) {
  return (
    <View
      accessible
      accessibilityLabel="Loading"
      style={{ gap: 12, padding: 24, width: '100%', maxWidth: 520 }}
    >
      {(['37%', '100%', '70%'] as const).map((width, i) => (
        <View
          key={i}
          style={{
            height: i === 1 ? 128 : 16,
            width,
            backgroundColor: c.surface,
            borderRadius: 16,
          }}
        />
      ))}
    </View>
  );
}
