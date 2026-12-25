import { useTranslate } from './language';
import React, { createContext, useContext } from 'react';
import {
  Pressable,
  Text,
  View,
  TextInput,
  StyleSheet,
  ScrollView,
  type TextInputProps,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
export const dark = {
  bg: '#080909',
  surface: '#181a1b',
  line: '#2B2D31',
  ink: '#FAFAFB',
  muted: '#A7ABB4',
  accent: '#C2FF39',
  accentInk: '#121709',
};
export const bright = {
  bg: '#F5F7EF',
  surface: '#FFFFFF',
  line: '#CAD0C4',
  ink: '#162016',
  muted: '#536052',
  accent: '#C2FF39',
  accentInk: '#121709',
};
export const Theme = createContext(dark);
export const usePalette = () => useContext(Theme);
export function Label({ children }: { children: React.ReactNode }) {
  const tr = useTranslate();
  const c = usePalette();
  return (
    <Text
      style={{
        fontWeight: '800',
        fontSize: 11,
        letterSpacing: 1.6,
        color: c.muted,
      }}
    >
      {tr(children) as React.ReactNode}
    </Text>
  );
}
export function Title({ children }: { children: React.ReactNode }) {
  const tr = useTranslate();
  const c = usePalette();
  return (
    <Text
      accessibilityRole="header"
      style={{
        fontSize: 32,
        fontWeight: '900',
        letterSpacing: -1.3,
        color: c.ink,
      }}
    >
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
  const tr = useTranslate();
  const c = usePalette();
  const color = secondary ? c.ink : c.accentInk;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: secondary ? c.surface : c.accent,
        borderColor: secondary ? c.line : c.accent,
        borderWidth: 0,
        borderRadius: 26,
        paddingVertical: 13,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 9,
        transform:[{scale:pressed?.97:1}],opacity: disabled ? 0.5 : pressed ? 0.76 : 1,
      })}
    >
      {icon && <Feather name={icon} color={color} size={16} />}
      <Text style={{ color, fontWeight: '800', fontSize: 15 }}>
        {tr(title) as string}
      </Text>
    </Pressable>
  );
}
export function Card({ children }: { children: React.ReactNode }) {
  const c = usePalette();
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: 20,
        borderWidth: 0,
        borderColor: c.line,
        padding: 18,
        gap: 10,
      }}
    >
      {children}
    </View>
  );
}
export function Page({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 19, paddingBottom: 40, gap: 17 }}
    >
      {children}
    </ScrollView>
  );
}
export function Field(props: TextInputProps) {
  const tr = useTranslate();
  const c = usePalette();
  return (
    <TextInput
      placeholderTextColor={c.muted}
      {...props}
      placeholder={tr(props.placeholder) as string|undefined}
      accessibilityLabel={tr(props.accessibilityLabel??props.placeholder) as string|undefined}
      style={{
        color: c.ink,
        backgroundColor: c.surface,
        borderColor: c.line,
        borderWidth: 0,
        borderRadius: 12,
        padding: 13,
        fontSize: 16,
      }}
    />
  );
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
  const tr = useTranslate();
  const c = usePalette();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <Pressable
            key={o}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => toggle(o)}
            style={{
              borderWidth: 0,
              borderColor: on ? c.accent : c.line,
              backgroundColor: on ? c.accent : c.surface,
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 11,
            }}
          >
            <Text
              style={{ fontWeight: '700', color: on ? c.accentInk : c.ink }}
            >
              {tr(o) as string}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
