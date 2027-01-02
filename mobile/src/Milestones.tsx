import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  cancelAnimation,
  type SharedValue,
} from 'react-native-reanimated';
import { LiveTrace, useMotionOff, dataEase } from './LiveTrace';
import { motion, typography } from './theme';
import { usePalette } from './ui';
import { useTranslate } from './language';
import { Count } from './Shared';

export function Hydration({ ml }: { ml: number }) {
  const c = usePalette(),
    off = useMotionOff();
  const amount = Number.isInteger(ml) && ml > 0 && ml < 100000 ? ml : 0;
  const level = useSharedValue(0);
  const fraction = amount ? (((amount - 1) % 250) + 1) / 250 : 0;
  useEffect(() => {
    if (!off && fraction && level.value === fraction) level.value = 0;
    level.value = off
      ? fraction
      : withTiming(fraction, { duration: motion.draw, easing: dataEase });
    return () => cancelAnimation(level);
  }, [amount, fraction, off, level]);
  const water = useAnimatedStyle(() => ({ transform: [{ translateY: 58 * (1 - level.value) }] }));
  const swell = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.sin(level.value * Math.PI * 3) * 6 },
      { rotate: (off ? 0 : Math.sin(level.value * Math.PI * 4) * 8) + 'deg' },
    ],
  }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View
        importantForAccessibility="no-hide-descendants"
        style={{
          width: 52,
          height: 66,
          overflow: 'hidden',
          borderColor: c.chart,
          borderWidth: 2,
          borderTopWidth: 0,
          borderBottomLeftRadius: 14,
          borderBottomRightRadius: 14,
        }}
      >
        <Animated.View
          style={[
            { position: 'absolute', bottom: 0, width: 48, height: 56, backgroundColor: c.tinted },
            water,
          ]}
        >
          <Animated.View style={[{ left: -12, top: -4, width: 72 }, swell]}>
            <LiveTrace
              label="Water level"
              height={12}
              width={72}
              color={c.signal}
              fraction={amount ? 1 : 0}
              points={[
                [0, 5],
                [12, 3],
                [24, 4],
                [36, 6],
                [48, 7],
                [60, 5],
                [72, 4],
              ]}
              stroke={2}
            />
          </Animated.View>
        </Animated.View>
      </View>
      <View style={{ flex: 1 }}>
        <Count value={amount} suffix=" ml" />
        <Text style={[typography.small, { color: c.muted }]}>One glass represents 250 ml</Text>
      </View>
    </View>
  );
}
function Spark({ n, p }: { n: number; p: SharedValue<number> }) {
  const c = usePalette();
  const style = useAnimatedStyle(() => {
    const a = (n * Math.PI) / 4,
      f = Math.max(0, (p.value - 0.36) / 0.64),
      r = 15 + 26 * f;
    return {
      opacity: f > 0 ? 1 - f : 0,
      transform: [{ translateX: Math.cos(a) * r }, { translateY: Math.sin(a) * r }],
    };
  });
  return (
    <Animated.View
      style={[
        { position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: c.signal },
        style,
      ]}
    />
  );
}
export function AwardNotice({ name }: { name: string }) {
  const c = usePalette(),
    off = useMotionOff(),
    tr = useTranslate(),
    p = useSharedValue(0);
  useEffect(() => {
    p.value = off ? 1 : withTiming(1, { duration: 850 });
    return () => cancelAnimation(p);
  }, [off, p]);
  const flip = useAnimatedStyle(() => ({
    transform: [{ perspective: 380 }, { rotateY: (1 - Math.min(1, p.value * 1.6)) * 180 + 'deg' }],
  }));
  const fill = useAnimatedStyle(() => ({ transform: [{ scale: Math.min(1, p.value * 1.8) }] }));
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessible
      accessibilityLabel={tr('Achievement earned') + ' ' + tr(name)}
      style={{
        position: 'absolute',
        top: 12,
        alignSelf: 'center',
        maxWidth: '94%',
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 24,
        paddingHorizontal: 24,
        paddingVertical: 16,
        gap: 16,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.raised,
        elevation: 8,
      }}
    >
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={[
            {
              width: 46,
              height: 46,
              borderRadius: 23,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: c.tinted,
            },
            flip,
          ]}
        >
          <Animated.View
            style={[
              {
                position: 'absolute',
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: c.accent,
              },
              fill,
            ]}
          />
          <Feather name="award" size={25} color={c.accentInk} />
        </Animated.View>
        {!off && Array.from({ length: 8 }, (_, n) => <Spark key={n} p={p} n={n} />)}
      </View>
      <View style={{ flexShrink: 1 }}>
        <Text style={[typography.label, { color: c.signal }]}>{tr('Achievement earned')}</Text>
        <Text style={[typography.h, { color: c.ink }]}>{tr(name)}</Text>
      </View>
    </View>
  );
}
