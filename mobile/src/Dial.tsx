import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  interpolate,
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
// The floating shoe signals an active tracker. Only measured changes create a +N.
export function StepFloat({ count, small = false }: { count: number; small?: boolean }) {
  const quiet = useMotionOff();
  const lift = useSharedValue(0),
    rise = useSharedValue(1);
  const prev = useRef(count);
  const [delta, set] = React.useState(0);
  useEffect(() => {
    lift.value = quiet ? 0 : withRepeat(withTiming(1, { duration: 1400 }), -1, true);
    return () => cancelAnimation(lift);
  }, [quiet, lift]);
  useEffect(() => {
    const n = count - prev.current;
    prev.current = count;
    if (quiet) {
      rise.value = 1;
      return;
    }
    if (n <= 0 || small) return;
    set(n);
    rise.value = 0;
    rise.value = withTiming(1, { duration: 940, easing: dataEase });
  }, [count, quiet, small, rise]);
  const bob = useAnimatedStyle(() => ({
    transform: [
      { translateY: lift.value * (small ? -3 : -6) },
      { rotate: lift.value * 8 - 4 + 'deg' },
    ],
  }));
  const fly = useAnimatedStyle(() => ({
    opacity: interpolate(rise.value, [0, 0.12, 0.65, 1], [0, 1, 1, 0]),
    transform: [{ translateY: -rise.value * 22 }],
  }));
  const d = small ? 22 : 36;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        right: '3%',
        top: '12%',
        alignItems: 'center',
        width: d,
        height: d,
      }}
    >
      <Animated.View
        style={[
          {
            borderRadius: d / 2,
            width: d,
            height: d,
            backgroundColor: dark.signal,
            borderColor: dark.bg,
            borderWidth: 2,
            justifyContent: 'center',
            alignItems: 'center',
          },
          bob,
        ]}
      >
        <Ionicons name="footsteps" color={dark.bg} size={small ? 12 : 19} />
      </Animated.View>
      {!!delta && !small && (
        <Animated.Text
          style={[
            {
              position: 'absolute',
              bottom: d - 4,
              color: dark.signal,
              fontWeight: '800',
              fontSize: 16,
            },
            fly,
          ]}
        >
          +{delta}
        </Animated.Text>
      )}
    </View>
  );
}
export function Dial({
  value,
  size,
  goal,
  caption,
  today,
  tracked,
}: {
  value: number;
  size: number;
  goal: number;
  caption: string;
  today: boolean;
  tracked?: number;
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
      {today && tracked !== undefined && <StepFloat count={tracked} />}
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
