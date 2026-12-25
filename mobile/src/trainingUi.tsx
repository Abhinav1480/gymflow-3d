import {dark} from './ui';
import * as Haptics from 'expo-haptics';
import {useTranslate} from './language';
import React, { createContext, useContext } from 'react';
import {
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
} from 'react-native';
import type { TextInputProps, TextStyle } from 'react-native';
export const ThemeContext = createContext(false);
export function useColors() {
  const light = useContext(ThemeContext);
  return light
    ? {
        bg: '#f5f6ef',
        panel: '#fff',
        text: '#141a13',
        dim: '#515a50',
        line: '#cbd2c6',
        accent: '#456100',
        chip: '#e6efd7',
      }
    : {
        bg: dark.bg,
        panel: dark.surface,
        text: '#f5f7f1',
        dim: '#a7abb4',
        line: '#2b2d31',
        accent: dark.accent,
        chip: '#293419',
      };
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
      style={[
        {
          color: label ? c.accent : kind === 'dim' ? c.dim : c.text,
          fontSize: title ? 32 : h ? 20 : label ? 11 : 15,
          fontWeight: title || h ? '800' : label ? '700' : '400',
          letterSpacing: label ? 1.4 : title ? -1 : 0,
        },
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
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={()=>{void Haptics.selectionAsync().catch(()=>{});onPress()}}
      style={({ pressed }) => ({
        borderRadius: 24,
        borderWidth: 0,
        borderColor: active ? c.accent : c.line,
        backgroundColor: active ? c.accent : c.line,
        paddingHorizontal: 13,
        paddingVertical: 10,
        minHeight: 44,
        justifyContent: 'center',
        transform:[{scale:pressed?.96:1}],opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
      })}
    >
      <T style={{ color: active ? (c.accent==='#456100'?'white':dark.accentInk) : c.text, fontWeight: '600' }}>
        {title}
      </T>
    </Pressable>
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
  const c = useColors();
  return (
    <View
      style={{
        backgroundColor: c.panel,
        borderRadius: 18,
        padding: 16,
        gap: 10,
        borderWidth: 0,
        borderColor: c.line,
      }}
    >
      {children}
    </View>
  );
}
export function Field(props: TextInputProps) {
  const tr=useTranslate();
  const c = useColors();
  return (
    <TextInput
      {...props}
      placeholder={tr(props.placeholder) as string | undefined}
      accessibilityLabel={tr(props.accessibilityLabel ?? props.placeholder) as string|undefined}
      placeholderTextColor={c.dim}
      style={[
        {
          color: c.text,
          backgroundColor: c.bg,
          borderColor: c.line,
          borderWidth: 0,
          borderRadius: 10,
          padding: 10,
          minHeight: 44,
        },
        props.style,
      ]}
    />
  );
}
export function Page({ children, scrollEnabled = true }: { children: React.ReactNode; scrollEnabled?:boolean }) {
  const c = useColors();
  return (
    <ScrollView
      scrollEnabled={scrollEnabled}
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 56 }}
    >
      {children}
    </ScrollView>
  );
}
export function durationText(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
