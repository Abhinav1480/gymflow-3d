import Animated from 'react-native-reanimated';
import { useTrackingScroll } from './Scroll';
import { Action, bright, dark, Input, Surface, typography, useLayout } from './design';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTranslate } from './language';
import React, { createContext, useContext } from 'react';
import { Text, View, ScrollView, type TextInputProps, type TextStyle } from 'react-native';
export const ThemeContext = createContext(false);
export const useTrainingPalette = () => (useContext(ThemeContext) ? bright : dark);
export function useColors() {
  const c = useTrainingPalette();
  return { ...c, panel: c.surface, text: c.ink, dim: c.muted, accent: c.signal, chip: c.tinted };
}
export function T({
  children,
  kind = 'normal',
  style,
}: {
  children: React.ReactNode;
  kind?: 'normal' | 'title' | 'h' | 'dim' | 'label';
  style?: TextStyle;
}) {
  const c = useColors();
  const tr = useTranslate();
  const title = kind === 'title',
    h = kind === 'h',
    label = kind === 'label';
  return (
    <Text
      accessibilityRole={title ? 'header' : undefined}
      style={[
        title
          ? typography.title
          : h
            ? typography.h
            : label
              ? typography.label
              : kind === 'dim'
                ? typography.small
                : typography.body,
        { color: label ? c.muted : kind === 'dim' ? c.dim : c.text, flexShrink: 1 },
        style,
      ]}
    >
      {tr(children) as React.ReactNode}
    </Text>
  );
}
export function Button({
  title,
  onPress,
  active = false,
  disabled,
  icon,
  primary,
}: {
  title: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  primary?: boolean;
  icon?: React.ComponentProps<typeof Feather>['name'];
}) {
  const c = useTrainingPalette();
  return (
    <Action
      c={c}
      compact={!primary}
      primary={primary}
      selected={primary ? undefined : active}
      title={title}
      icon={icon}
      disabled={disabled}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
    />
  );
}
export function Row({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
      }}
    >
      {children}
    </View>
  );
}
export function Card({ children }: { children: React.ReactNode }) {
  return <Surface c={useTrainingPalette()}>{children}</Surface>;
}
export function Field(props: TextInputProps) {
  return <Input c={useTrainingPalette()} {...props} />;
}
export function Page({
  children,
  scrollEnabled = true,
}: {
  children: React.ReactNode;
  scrollEnabled?: boolean;
}) {
  const c = useTrainingPalette(),
    { page } = useLayout();
  const onScroll = useTrackingScroll();
  return (
    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      style={{ flex: 1, backgroundColor: c.bg }}
      scrollEnabled={scrollEnabled}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={page}
    >
      {children}
    </Animated.ScrollView>
  );
}
export function durationText(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
