import React, { useEffect, useRef } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  cancelAnimation,
} from 'react-native-reanimated';
import { useMotionOff, dataEase, LiveTrace } from './LiveTrace';
import { dark, typography } from './theme';
import * as Haptics from 'expo-haptics';

function Digit({ n, size }: { n: number; size: number }) {
  const off = useMotionOff(),
    y = useSharedValue(n);
  useEffect(() => {
    if (off) {
      y.value = n;
      return;
    }
    y.value = withTiming(
      n === 0 && y.value >= 8 ? 10 : n,
      { duration: 280, easing: dataEase },
      (done) => {
        if (done) y.value = n;
      },
    );
    return () => cancelAnimation(y);
  }, [n, off, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -size * y.value }] }));
  return (
    <View style={{ overflow: 'hidden', height: size, width: size * 0.44 }}>
      <Animated.View style={[{ height: size * 11 }, style]}>
        {Array.from('01234567890', (d, i) => (
          <Text
            allowFontScaling={false}
            key={i}
            style={{
              fontFamily: 'BarlowExtra',
              fontSize: size * 0.86,
              height: size,
              lineHeight: size,
              includeFontPadding: false,
              color: dark.ink,
              textAlign: 'center',
            }}
          >
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}
export function Dial({
  value,
  size,
  goal,
  caption,
  today,
}: {
  value: number;
  size: number;
  goal: number;
  caption: string;
  today: boolean;
}) {
  const prev = useRef({ value, goal }),
    pulsed = useRef(false),
    pulse = useSharedValue(1),
    off = useMotionOff();
  useEffect(() => {
    if (
      today &&
      prev.current.goal === goal &&
      prev.current.value < goal &&
      value >= goal &&
      !pulsed.current &&
      !off
    ) {
      pulsed.current = true;
      pulse.value = withSequence(
        withTiming(1.045, { duration: 200 }),
        withTiming(1, { duration: 260 }),
      );
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    prev.current = { value, goal };
  }, [today, value, goal, pulse, off]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const digits = String(value);
  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          alignSelf: 'center',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <View style={{ position: 'absolute' }}>
        <LiveTrace
          ring
          width={size}
          height={size}
          label={caption}
          description={value + ' of ' + goal + ' steps'}
          fraction={value / goal}
          stroke={9}
          ticks={80}
        />
      </View>
      <Text style={[typography.label, { color: dark.muted }]}>{caption}</Text>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row' }}
      >
        {Array.from(digits, (d, i) => (
          <Digit
            key={digits.length - i}
            n={+d}
            size={Math.min(size * 0.32, (size * 1.55) / digits.length)}
          />
        ))}
      </View>
      <Text style={{ color: dark.signal, fontWeight: '700' }}>
        {Math.round((value * 100) / goal)}% of goal
      </Text>
    </Animated.View>
  );
}
