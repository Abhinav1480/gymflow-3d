import React, { useRef, useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, AppState } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LiveTrace, useMotionOff } from './LiveTrace';
import { usePalette, Field } from './ui';
import { Target, useLayout } from './design';
import { typography, motion, ink } from './theme';
import { durationText, Button } from './trainingUi';

export function Timer({
  remaining,
  paused,
  seconds,
  sets,
  planned,
}: {
  remaining: number;
  paused: boolean;
  seconds: number;
  sets: number;
  planned: number;
}) {
  const c = usePalette(),
    { small, compact } = useLayout(),
    quiet = useMotionOff();
  const previous = useRef(remaining),
    denominator = useRef(Math.max(remaining, seconds * 1000, 1));
  const left = Math.ceil(remaining / 1000);
  useEffect(() => {
    if (remaining > previous.current + 1000)
      denominator.current = Math.max(remaining, seconds * 1000);
    if (
      !paused &&
      !quiet &&
      left > 0 &&
      left <= 5 &&
      Math.ceil(previous.current / 1000) > left &&
      AppState.currentState === 'active'
    )
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    previous.current = remaining;
  }, [left, remaining, paused, quiet, seconds]);
  const size = compact ? 128 : small ? 154 : 188;
  const label = remaining ? durationText(left * 1000) : sets + ' / ' + planned;
  return (
    <View
      style={{
        alignSelf: 'center',
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View style={{ position: 'absolute' }}>
        <LiveTrace
          width={size}
          height={size}
          label={remaining ? 'Rest remaining' : 'Sets logged'}
          description={label}
          fraction={
            remaining
              ? Math.max(0, (remaining - (paused ? 0 : 500)) / denominator.current)
              : sets / Math.max(planned, 1)
          }
          track={c.line}
          stroke={remaining && left <= 5 ? 11 : 7}
          color={remaining && left > 5 ? ink.mellow : c.signal}
          duration={paused ? 0 : remaining ? 500 : 650}
          linear={!!remaining}
          ring
        />
      </View>
      <Text style={[typography.label, { color: c.muted }]}>
        {paused ? 'PAUSED' : remaining ? 'REST' : 'SETS'}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[typography.metric, { fontSize: size * 0.29, color: c.ink, maxWidth: size * 0.72 }]}
      >
        {label}
      </Text>
    </View>
  );
}

export function Stepper({
  value,
  change,
  label,
  load = false,
}: {
  value: string;
  change: (next: string) => void;
  label: string;
  load?: boolean;
}) {
  const c = usePalette(),
    v = useRef(value),
    timer = useRef<ReturnType<typeof setInterval> | null>(null);
  v.current = value;
  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }
  useEffect(() => {
    const sub = AppState.addEventListener('change', stop);
    return () => {
      sub.remove();
      stop();
    };
  }, []);
  function adjust(delta: number) {
    v.current = String(
      Math.min(
        load ? Number.MAX_SAFE_INTEGER : 3600,
        Math.max(load ? 0 : 1, (Number(v.current) || 0) + delta * (load ? 0.5 : 1)),
      ),
    );
    change(v.current);
  }
  const control = (delta: number) => (
    <Target
      accessibilityLabel={(delta > 0 ? 'Increase ' : 'Decrease ') + label}
      onPress={() => adjust(delta)}
      onLongPress={() => {
        stop();
        adjust(delta);
        timer.current = setInterval(() => adjust(delta), 115);
      }}
      onPressOut={stop}
      style={{
        height: 50,
        width: 50,
        backgroundColor: c.raised,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: 26, color: c.ink }}>{delta > 0 ? '+' : '−'}</Text>
    </Target>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Text style={[typography.action, { color: c.muted, flex: 1, textAlign: 'left' }]}>
        {label}
      </Text>
      {control(-1)}
      <Field
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        keyboardType={load ? 'decimal-pad' : 'number-pad'}
        selectTextOnFocus
        style={{
          flex: 1,
          minWidth: 58,
          fontSize: 23,
          textAlign: 'center',
          paddingHorizontal: 2,
          paddingVertical: 4,
        }}
      />
      {control(1)}
    </View>
  );
}

export function Guide({ children }: { children: React.ReactNode }) {
  const [show, open] = useState(false),
    c = usePalette(),
    quiet = useMotionOff();
  const dismiss = () => open(false);
  const gesture = Gesture.Pan().onEnd((e) => {
    if (e.translationY > 46) runOnJS(dismiss)();
  });
  const launch = Gesture.Pan().onEnd((e) => {
    if (e.translationY < -30) runOnJS(open)(true);
  });
  return (
    <>
      <GestureDetector gesture={launch}>
        <View collapsable={false}>
          <Button title="Form & instructions" icon="chevron-up" onPress={() => open(true)} />
        </View>
      </GestureDetector>
      <Modal
        transparent
        visible={show}
        onRequestClose={dismiss}
        animationType={quiet ? 'none' : 'slide'}
      >
        <GestureHandlerRootView
          style={{ flex: 1, backgroundColor: ink.scrim, justifyContent: 'flex-end' }}
        >
          <Target accessibilityLabel="Dismiss" style={{ flex: 1 }} onPress={dismiss} />
          <View
            style={{
              maxHeight: '88%',
              backgroundColor: c.bg,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 16,
            }}
          >
            <GestureDetector gesture={gesture}>
              <View
                collapsable={false}
                style={{ height: 48, justifyContent: 'center', alignItems: 'center' }}
              >
                <View style={{ height: 5, width: 50, borderRadius: 6, backgroundColor: c.chart }} />
              </View>
            </GestureDetector>
            <Button title="Back to session" onPress={dismiss} />
            <ScrollView contentContainerStyle={{ gap: 12, paddingVertical: 18 }}>
              {show && children}
            </ScrollView>
          </View>
        </GestureHandlerRootView>
      </Modal>
    </>
  );
}
export function Logged({ children, fresh }: { children: React.ReactNode; fresh: boolean }) {
  const off = useMotionOff(),
    y = useSharedValue(fresh && !off ? -28 : 0);
  useEffect(() => {
    y.value = off ? 0 : withSpring(0, motion.snappy);
  }, [off, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
export function RecordButton({
  editing,
  disabled,
  save,
}: {
  editing: boolean;
  disabled: boolean;
  save: () => void;
}) {
  const [saved, set] = useState(false),
    quiet = useMotionOff(),
    k = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  useEffect(() => {
    if (saved) {
      const t = setTimeout(() => set(false), 720);
      return () => clearTimeout(t);
    }
  }, [saved]);
  return (
    <Animated.View style={style}>
      <Button
        title={saved ? 'Saved' : editing ? 'Save changes' : 'Log set'}
        primary
        icon={saved ? 'check' : 'plus'}
        disabled={disabled}
        onPress={() => {
          if (saved) return;
          save();
          set(true);
          if (!quiet)
            k.value = withSequence(
              withTiming(0.95, { duration: 80 }),
              withSpring(1, motion.snappy),
            );
        }}
      />
    </Animated.View>
  );
}
