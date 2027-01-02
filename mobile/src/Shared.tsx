import React, { useEffect, useState } from 'react';
import { Text, View, TextInput, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  useAnimatedProps,
  cancelAnimation,
} from 'react-native-reanimated';
import { Target } from './design';
import { usePalette } from './ui';
import { motion, typography } from './theme';
import { useMotionOff, dataEase } from './LiveTrace';
import { useTranslate } from './language';

export function Segments({
  labels,
  index,
  choose,
}: {
  labels: string[];
  index: number;
  choose: (i: number) => void;
}) {
  const c = usePalette(),
    quiet = useMotionOff(),
    tr = useTranslate(),
    [width, setWidth] = useState(0);
  const size = Math.max(0, (width - 8) / labels.length),
    x = useSharedValue(0);
  useEffect(() => {
    x.value = quiet ? index * size : withSpring(index * size, motion.smooth);
  }, [size, index, quiet, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ backgroundColor: c.surface, borderRadius: 18, padding: 4, flexDirection: 'row' }}
    >
      {index >= 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 4,
              top: 4,
              bottom: 4,
              width: size,
              backgroundColor: c.tinted,
              borderRadius: 15,
            },
            style,
          ]}
        />
      )}
      {labels.map((label, i) => (
        <Target
          key={label}
          accessibilityRole="tab"
          accessibilityState={{ selected: i === index }}
          onPress={() => choose(i)}
          style={{
            flex: 1,
            padding: 6,
            minHeight: 48,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              color: i === index ? c.signal : c.muted,
              textAlign: 'center',
              fontWeight: '700',
              fontSize: 14,
            }}
          >
            {tr(label)}
          </Text>
        </Target>
      ))}
    </View>
  );
}

const NumberField = Animated.createAnimatedComponent(TextInput);
export function Count({
  value,
  suffix = '',
  style,
}: {
  value: number;
  suffix?: string;
  style?: TextStyle;
}) {
  const quiet = useMotionOff(),
    c = usePalette(),
    n = useSharedValue(0);
  useEffect(() => {
    n.value = quiet ? value : withTiming(value, { duration: motion.draw, easing: dataEase });
    return () => cancelAnimation(n);
  }, [quiet, n, value]);
  const animatedProps = useAnimatedProps(() => ({
    text: Math.round(n.value * 10) / 10 + suffix,
    defaultValue: Math.round(n.value * 10) / 10 + suffix,
  }));
  return (
    <NumberField
      accessibilityLabel={String(value) + suffix}
      pointerEvents="none"
      editable={false}
      underlineColorAndroid="transparent"
      animatedProps={animatedProps}
      style={[typography.metric, { color: c.ink, padding: 0 }, style]}
    />
  );
}

export function Empty({ title, hint }: { title: string; hint: string }) {
  const c = usePalette();
  return (
    <View style={{ paddingVertical: 12, gap: 6 }}>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end', height: 38 }}
      >
        {[14, 21, 18, 28, 24, 35, 30].map((height, i) => (
          <View
            key={i}
            style={{
              width: 12,
              borderRadius: 5,
              height,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: c.chart,
              opacity: 0.52,
            }}
          />
        ))}
      </View>
      <Text style={[typography.h, { color: c.ink }]}>{title}</Text>
      <Text style={[typography.body, { color: c.muted }]}>{hint}</Text>
    </View>
  );
}
