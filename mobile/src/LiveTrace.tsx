import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { AccessibilityInfo, AppState, View } from 'react-native';
import { Canvas, Path, BlurMask, Circle, Skia, DashPathEffect } from '@shopify/react-native-skia';
import {
  useSharedValue,
  useDerivedValue,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import { dark, motion } from './theme';

const Quiet = createContext(true);
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [reduced, set] = useState(true),
    [active, foreground] = useState(AppState.currentState === 'active');
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(set);
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    const b = AppState.addEventListener('change', (s) => foreground(s === 'active'));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  return <Quiet.Provider value={reduced || !active}>{children}</Quiet.Provider>;
}
export const useMotionOff = () => useContext(Quiet);
export const dataEase = Easing.out(Easing.cubic);
type Props = {
  label: string;
  fraction: number;
  height: number;
  width?: number;
  ring?: boolean;
  ticks?: number;
  color?: string;
  track?: string;
  stroke?: number;
  duration?: number;
  linear?: boolean;
  points?: number[][];
  description?: string;
  from?: number;
};
export function LiveTrace({
  label,
  fraction,
  height,
  width,
  ring = false,
  ticks = 0,
  color = dark.signal,
  track = dark.line,
  stroke = 4,
  duration = motion.draw,
  linear,
  points,
  description,
  from,
}: Props) {
  const [measured, resize] = useState(0),
    w = width ?? measured,
    off = useMotionOff();
  const target = Math.max(0, Math.min(1, fraction || 0));
  const p = useSharedValue(from ?? 0);
  useEffect(() => {
    if (from != null) p.value = from;
    p.value =
      off || !duration
        ? target
        : withTiming(target, { duration, easing: linear ? Easing.linear : dataEase });
    return () => cancelAnimation(p);
  }, [off, target, duration, linear, p, from]);
  const r = Math.max(1, Math.min(w, height) / 2 - stroke - 3),
    pad = stroke + 1;
  const path = useMemo(() => {
    const path = Skia.Path.Make();
    if (ring)
      path.addArc({ x: w / 2 - r, y: height / 2 - r, width: r * 2, height: r * 2 }, -90, 359.99);
    else if (points) points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    else {
      path.moveTo(pad, height / 2);
      path.lineTo(w - pad, height / 2);
    }
    return path;
  }, [r, ring, height, w, points, pad]);
  const cx = useDerivedValue(() =>
    ring ? w / 2 + Math.sin(p.value * Math.PI * 2) * r : pad + (w - 2 * pad) * p.value,
  );
  const cy = useDerivedValue(() =>
    ring ? height / 2 - Math.cos(p.value * Math.PI * 2) * r : height / 2,
  );
  const opacity = useDerivedValue(() => (p.value > 0 ? 1 : 0));
  const unit = (ring ? Math.PI * 2 * r : Math.max(w - 2 * pad, 1)) / Math.max(ticks, 1);
  const dash = ticks ? <DashPathEffect intervals={[unit * 0.68, unit * 0.32]} /> : null;
  // Resample both chart windows to the same number of coordinates before morphing.
  const coords = useMemo(() => {
    if (!points) return [];
    return Array.from({ length: 175 }, (_, i) => {
      const x = (i * (points.length - 1)) / 174,
        j = Math.floor(x),
        a = points[j],
        b = points[j + 1] ?? a;
      return [a[0] + (b[0] - a[0]) * (x - j), a[1] + (b[1] - a[1]) * (x - j)];
    }).flat();
  }, [points]);
  const shape = useSharedValue(coords);
  useEffect(() => {
    if (coords.length)
      shape.value = off ? coords : withTiming(coords, { duration: motion.draw, easing: dataEase });
  }, [coords, off, shape]);
  const morph = useDerivedValue(() => {
    const xy = shape.value;
    if (!xy.length) return 'M 0 0';
    let d = 'M ' + xy[0] + ' ' + xy[1];
    for (let i = 2; i < xy.length; i += 2) d += ' L ' + xy[i] + ' ' + xy[i + 1];
    return d;
  });
  const line = {
    path: points ? morph : path,
    style: 'stroke' as const,
    strokeWidth: stroke,
    strokeCap: ticks ? ('butt' as const) : ('round' as const),
  };
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => {
        if (!width) resize(e.nativeEvent.layout.width);
      }}
      style={{ height, width: width ?? '100%' }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100), text: description }}
    >
      {w > 0 && (
        <Canvas style={{ width: w, height }}>
          {!points && (
            <Path {...line} color={track}>
              {dash}
            </Path>
          )}
          <Path {...line} end={p} opacity={0.48} color={color}>
            <BlurMask blur={3} style="normal" />
          </Path>
          <Path {...line} end={p} color={color}>
            {dash}
          </Path>
          {!points && <Circle cx={cx} cy={cy} r={stroke * 0.75} color={color} opacity={opacity} />}
        </Canvas>
      )}
    </View>
  );
}
