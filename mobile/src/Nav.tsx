import React, { useEffect, useContext, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { IconKey, Target, useLayout } from './design';
import { motion } from './theme';
import { useMotionOff } from './LiveTrace';
import type { Screen } from './Home';
import { LanguageContext } from './language';
import { usePalette } from './ui';

import { Offset } from './Scroll';
type Props = {
  screen: Screen;
  back: () => void;
  go: (s: Screen) => void;
  quick: () => void;
  active: boolean;
};
const tabs = ['home', 'workouts', 'session', 'nutrition', 'profile'] as const;
const icons = ['home', 'calendar', 'play', 'coffee', 'user'] as const;
export function Header({ screen, back, go }: Props) {
  const y = useContext(Offset),
    quiet = useMotionOff(),
    c = usePalette();
  const style = useAnimatedStyle(() => ({
    paddingVertical: quiet ? 3 : Math.max(0, 7 - (y?.value ?? 0) / 12),
  }));
  const root = tabs.some((s) => s === screen);
  return (
    <Animated.View
      style={[
        {
          width: '100%',
          maxWidth: 960,
          alignSelf: 'center',
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        style,
      ]}
    >
      <Target
        accessibilityLabel={root ? 'Home' : 'Go back'}
        onPress={root ? () => go('home') : back}
        style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 5 }}
      >
        {!root && <Feather name="arrow-left" size={22} color={c.ink} />}
        <Feather name="zap" size={23} color={c.signal} />
        <Text
          style={{
            fontWeight: '900',
            fontSize: 20,
            fontStyle: 'italic',
            letterSpacing: -0.9,
            color: c.ink,
          }}
        >
          FORGE
        </Text>
      </Target>
      <IconKey
        c={c}
        name="bell"
        label="Reminder settings"
        selected={screen === 'reminders'}
        onPress={() => go('reminders')}
      />
    </Animated.View>
  );
}
export function Navigation({ screen, go, active, quick }: Props) {
  const { rail, compact } = useLayout(),
    quiet = useMotionOff(),
    c = usePalette(),
    lang = useContext(LanguageContext);
  const labels =
    lang === 'हिन्दी'
      ? ['होम', 'अभ्यास', active ? 'जारी रखें' : 'शुरू', 'आहार', 'आप']
      : lang === 'తెలుగు'
        ? ['హోమ్', 'శిక్షణ', active ? 'కొనసాగించు' : 'మొదలు', 'ఆహారం', 'మీరు']
        : ['Home', 'Train', active ? 'Resume' : 'Start', 'Fuel', 'You'];
  const idx =
    screen === 'home' || screen === 'form'
      ? 0
      : ['workouts', 'explore', 'assistant', 'analytics'].includes(screen)
        ? 1
        : ['nutrition', 'photo'].includes(screen)
          ? 3
          : 4;
  const [len, set] = useState(0),
    pos = useSharedValue(idx);
  useEffect(() => {
    pos.value = quiet ? idx : withSpring(idx, motion.smooth);
  }, [idx, pos, quiet]);
  const slide = useAnimatedStyle(() => ({
    transform: [
      { translateX: rail ? 0 : (pos.value * len) / 5 },
      { translateY: rail ? (pos.value * len) / 5 : 0 },
    ],
  }));
  return (
    <View
      style={{
        width: rail ? 86 : '100%',
        flexShrink: 0,
        backgroundColor: c.bg,
        borderColor: c.line,
        borderTopWidth: rail ? 0 : 1,
        borderRightWidth: rail ? 1 : 0,
      }}
    >
      <ScrollView
        scrollEnabled={rail}
        horizontal={!rail}
        contentContainerStyle={{ flexGrow: 1, alignItems: 'stretch' }}
        showsVerticalScrollIndicator={false}
      >
        <View
          onLayout={(e) => set(rail ? e.nativeEvent.layout.height : e.nativeEvent.layout.width)}
          style={{ flex: 1, flexDirection: rail ? 'column' : 'row', minHeight: rail ? 340 : 74 }}
        >
          {!!len && (
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  top: 6,
                  left: 0,
                  width: rail ? '100%' : len / 5,
                  height: 34,
                  alignItems: 'center',
                },
                slide,
              ]}
            >
              <View
                style={{
                  width: 52,
                  height: 34,
                  borderRadius: 22,
                  backgroundColor: c.tinted,
                  borderWidth: 1,
                  borderColor: c.signal,
                }}
              />
            </Animated.View>
          )}
          {tabs.map((s, i) => (
            <Target
              key={s}
              onPress={() => (i === 2 ? quick() : go(s))}
              accessibilityLabel={labels[i]}
              accessibilityRole={i === 2 ? 'button' : 'tab'}
              accessibilityState={{ selected: idx === i }}
              style={{
                flex: 1,
                alignItems: 'center',
                minHeight: 56,
                minWidth: 48,
                paddingVertical: 6,
                gap: 5,
              }}
            >
              <View style={{ height: 34, justifyContent: 'center', alignItems: 'center' }}>
                {i === 2 ? (
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      backgroundColor: c.accent,
                      borderRadius: 25,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: -6,
                    }}
                  >
                    <Feather name="play" size={22} color={c.accentInk} />
                  </View>
                ) : (
                  <Feather name={icons[i]} size={20} color={idx === i ? c.signal : c.muted} />
                )}
              </View>
              <Text
                style={{
                  textAlign: 'center',
                  color: idx === i ? c.signal : c.ink,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {labels[i]}
              </Text>
            </Target>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
