import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { Canvas, Line, Circle, Path, BlurMask } from '@shopify/react-native-skia';
import Animated, {
  useSharedValue,
  useDerivedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { ink, typography, motion } from '../theme';
import { LiveTrace, useMotionOff } from '../LiveTrace';
import type { Point, RepState, Pattern } from './pose';
type XY = { x: number; y: number };
function useJoint(p: Point) {
  const off = useMotionOff(),
    pos = useSharedValue({ x: p.x, y: p.y });
  useEffect(() => {
    pos.value = withTiming({ x: p.x, y: p.y }, { duration: off ? 0 : 175 });
  }, [p.x, p.y, pos, off]);
  return pos;
}
function Bone({ a, b }: { a: Point; b: Point }) {
  const start = useJoint(a),
    end = useJoint(b);
  const visible = Math.min(a.confidence, b.confidence) > 0.55;
  return (
    <>
      <Line
        p1={start}
        p2={end}
        strokeWidth={2}
        opacity={visible ? 0.94 : 0.25}
        color={ink.signal}
      />
      <Circle c={start} r={5} color={ink.signal} opacity={visible ? 0.85 : 0.1}>
        <BlurMask blur={4} style="normal" />
      </Circle>
      <Circle c={start} r={3} color={visible ? ink.signal : ink.muted} />
      <Circle c={end} r={3} color={visible ? ink.signal : ink.muted} />
    </>
  );
}
function Arc({ a, b, c }: { a: Point; b: Point; c: Point }) {
  const p = useJoint(a),
    q = useJoint(b),
    r = useJoint(c);
  const d = useDerivedValue(() => {
    const s = Math.atan2(p.value.y - q.value.y, p.value.x - q.value.x);
    const t = Math.atan2(r.value.y - q.value.y, r.value.x - q.value.x);
    return (
      'M ' +
      (q.value.x + 20 * Math.cos(s)) +
      ' ' +
      (q.value.y + 20 * Math.sin(s)) +
      ' A 20 20 0 0 ' +
      (Math.sin(t - s) > 0 ? '1' : '0') +
      ' ' +
      (q.value.x + 20 * Math.cos(t)) +
      ' ' +
      (q.value.y + 20 * Math.sin(t))
    );
  });
  return <Path path={d} style="stroke" color={ink.ink} strokeWidth={2} />;
}
// Display interpolation is one-way. Only native observations reach advancePose.
export function SkeletonTrace({
  points,
  status,
  pattern,
  edges,
}: {
  points: Point[];
  status: RepState;
  pattern: Pattern;
  edges: string[][];
}) {
  const locate = (name: string) => points.find((p) => p.name === name && p.confidence > 0.12);
  const [a, b, c] = (
    pattern === 'Squat' ? ['Hip', 'Knee', 'Ankle'] : ['Shoulder', 'Elbow', 'Wrist']
  ).map((n) => locate((status.side ?? '') + n));
  return (
    <Canvas style={{ position: 'absolute', width: '100%', height: '100%' }}>
      {edges.map(([start, end]) => {
        const a = locate(start),
          b = locate(end);
        return a && b ? <Bone key={start + end} a={a} b={b} /> : null;
      })}
      {a && b && c && status.angle != null && <Arc a={a} b={b} c={c} />}
    </Canvas>
  );
}
export function Readings({ state, signal }: { state: RepState; signal: string }) {
  const quiet = useMotionOff(),
    size = useSharedValue(1);
  useEffect(() => {
    if (state.reps && !quiet)
      size.value = withSequence(withTiming(1.13, { duration: 90 }), withSpring(1, motion.snappy));
  }, [state.reps]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));
  return (
    <View style={{ backgroundColor: ink.bg, borderRadius: 16, padding: 16, gap: 4 }}>
      <Animated.Text
        accessibilityLiveRegion="polite"
        style={[typography.metric, style, { color: ink.ink, textAlign: 'center' }]}
      >
        {state.reps} reps
      </Animated.Text>
      <Text style={{ color: ink.ink }}>
        Joint bend · {state.angle == null ? 'Waiting for joints' : Math.round(state.angle) + '°'}
      </Text>
      <LiveTrace
        label="Joint bend"
        fraction={state.angle == null ? 0 : (180 - state.angle) / 180}
        height={16}
        duration={170}
      />
      <Text style={{ color: ink.muted }}>Confidence · {Math.round(state.confidence * 100)}%</Text>
      <LiveTrace
        label="Landmark confidence"
        color={state.confidence > 0.55 ? signal : ink.chart}
        height={14}
        fraction={state.confidence}
        duration={170}
      />
    </View>
  );
}
