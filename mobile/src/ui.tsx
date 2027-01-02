import Animated from 'react-native-reanimated';
import { useTrackingScroll } from './Scroll';
import React, { createContext, useContext } from 'react';
import { View, Text, ScrollView, type TextInputProps } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTranslate } from './language';
import { dark, bright, Action, Input, Surface, useLayout, typography } from './design';
export { dark, bright };
export const Theme = createContext(dark);
export const usePalette = () => useContext(Theme);
export function Label({ children }: { children: React.ReactNode }) {
  const tr = useTranslate();
  const c = usePalette();
  return (
    <Text style={[typography.label, { color: c.muted }]}>{tr(children) as React.ReactNode}</Text>
  );
}
export function Title({ children }: { children: React.ReactNode }) {
  const tr = useTranslate();
  const c = usePalette();
  return (
    <Text accessibilityRole="header" style={[typography.title, { color: c.ink }]}>
      {tr(children) as React.ReactNode}
    </Text>
  );
}
export function Body({ children }: { children: React.ReactNode }) {
  const tr = useTranslate();
  const c = usePalette();
  return (
    <Text style={{ fontSize: 15, lineHeight: 22, color: c.muted }}>
      {tr(children) as React.ReactNode}
    </Text>
  );
}
export function Button({
  title,
  onPress,
  secondary = false,
  icon,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  icon?: React.ComponentProps<typeof Feather>['name'];
  disabled?: boolean;
}) {
  return (
    <Action
      c={usePalette()}
      title={title}
      icon={icon}
      primary={!secondary}
      disabled={disabled}
      onPress={onPress}
    />
  );
}
export function Card({ children }: { children: React.ReactNode }) {
  return <Surface c={usePalette()}>{children}</Surface>;
}
export function Page({ children }: { children: React.ReactNode }) {
  const { page } = useLayout();
  const onScroll = useTrackingScroll();
  return (
    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={page}
    >
      {children}
    </Animated.ScrollView>
  );
}
export function Field(props: TextInputProps) {
  return <Input c={usePalette()} {...props} />;
}
export function Choices({
  options,
  selected,
  toggle,
}: {
  options: string[];
  selected: string[];
  toggle: (v: string) => void;
}) {
  const c = usePalette();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Action
          compact
          c={c}
          key={o}
          title={o}
          selected={selected.includes(o)}
          onPress={() => toggle(o)}
        />
      ))}
    </View>
  );
}
