import React, { useRef } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { motion } from './theme';
import { useMotionOff } from './LiveTrace';

// Paper navigation swaps React subtrees. Measure the actual title in window coordinates
// so the new screen can carry that element across without a second native navigation stack.
type Box = { id: string; x: number; y: number; width: number; height: number; time: number };
let start: Box | undefined;
export function rememberTitle(node: View | null, id: string) {
  const time = Date.now();
  node?.measureInWindow((x, y, width, height) => {
    if (width && height) start = { id, x, y, width, height, time };
  });
}
export function SharedTitle({ id, children }: { id: string; children: React.ReactNode }) {
  const node = useRef<View>(null),
    quiet = useMotionOff();
  const x = useSharedValue(0),
    y = useSharedValue(0),
    scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));
  return (
    <View
      ref={node}
      collapsable={false}
      style={{ zIndex: 2 }}
      onLayout={() => {
        const from = start;
        if (!from || from.id !== id) return;
        start = undefined;
        if (quiet || Date.now() - from.time > 1100) return;
        node.current?.measureInWindow((left, top, w, h) => {
          if (!w || !h) return;
          x.value = from.x - left + (from.width - w) / 2;
          y.value = from.y - top + (from.height - h) / 2;
          scale.value = Math.max(0.55, Math.min(1.65, from.height / h));
          x.value = withSpring(0, motion.smooth);
          y.value = withSpring(0, motion.smooth);
          scale.value = withSpring(1, motion.smooth);
        });
      }}
    >
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}
