import React, { useEffect, useRef, useState } from 'react';
import { AppState, Image, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  Button,
  Card,
  Page,
  Row,
  T,
  ThemeContext,
  useColors,
} from '../trainingUi';
import { analyzeFrame, vision } from './camera';
import { advancePose } from './pose';
import type { Pattern, Point, RepState } from './pose';
const initial: RepState = {
  reps: 0,
  phase: 'unknown',
  confidence: 0,
  feedback: 'Set your phone to the side so it can see your movement.',
};
function Form() {
  const c = useColors();
  const [permission, ask] = useCameraPermissions();
  const [active, setActive] = useState(false),
    [ready, setReady] = useState(false),
    [pattern, setPattern] = useState<Pattern>('Squat');
  const [status, setStatus] = useState(initial),
    [points, setPoints] = useState<Point[]>([]),
    [error, setError] = useState('');
  const [width, setWidth] = useState(0),
    [aspect, setAspect] = useState(0.75);
  const [image, setImage] = useState<string>();
  const ref = useRef<CameraView>(null);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') {
        setActive(false);
        setReady(false);
        setImage(undefined);
        setPoints([]);
      }
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!active || !ready || !vision) return;
    const model = vision;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function sample() {
      try {
        if (!ref.current) return;
        const data = await analyzeFrame(
          ref.current,
          (uri) => model.pose(uri),
          true,
        );
        if (cancelled) return;
        setAspect(data.aspect);
        setPoints(data.result);
        setImage(data.image);
        setStatus((old) => advancePose(data.result, pattern, data.aspect, old));
        timer = setTimeout(sample, 180);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Camera analysis failed.');
        setActive(false);
        setReady(false);
      }
    }
    void sample();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, ready, pattern]);
  const edges = [
    ['leftShoulder', 'rightShoulder'],
    ['leftHip', 'rightHip'],
    ...['left', 'right'].flatMap((s) =>
      [
        ['Shoulder', 'Elbow'],
        ['Elbow', 'Wrist'],
        ['Shoulder', 'Hip'],
        ['Hip', 'Knee'],
        ['Knee', 'Ankle'],
      ].map(([a, b]) => [s + a, s + b]),
    ),
  ];
  // Use the analyzed frame for the overlay so asynchronous camera capture does not displace joints.
  const height = 250,
    scale = Math.min(width / aspect, height),
    dx = (width - scale * aspect) / 2,
    dy = (height - scale) / 2;
  return (
    <Page>
      <T kind="title">Movement check</T>
      <T kind="dim">
        A side-on camera estimates reps from joint positions. Frames are
        processed on this device. Stop if movement feels painful or dizzy.
      </T>
      <Row>
        {(['Squat', 'Curl'] as Pattern[]).map((p) => (
          <Button
            key={p}
            active={p === pattern}
            disabled={active}
            title={p}
            onPress={() => {
              setPattern(p);
              setStatus(initial);
              setPoints([]);
              setImage(undefined);
            }}
          />
        ))}
      </Row>

      <Card>
        <T kind="label">SKELETON VIEW</T>
        <View
          style={{
            height,
            backgroundColor: c.bg,
            overflow: 'hidden',
            borderRadius: 12,
          }}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        >
          {active && permission?.granted && (
            <CameraView
              ref={ref}
              facing="back"
              style={{ position: 'absolute', width: '100%', height: '100%' }}
              onCameraReady={() => setReady(true)}
              onMountError={(e) => {
                setError(e.message);
                setActive(false);
                setReady(false);
              }}
            />
          )}
          {image && (
            <Image
              source={{ uri: image }}
              resizeMode="contain"
              style={{ position: 'absolute', width: '100%', height: '100%' }}
            />
          )}
          {edges.map(([a, b]) => {
            const first = points.find(
                (p) => p.name === a && p.confidence > 0.55,
              ),
              second = points.find((p) => p.name === b && p.confidence > 0.55);
            if (!first || !second) return null;
            const x = ((first.x + second.x) * scale * aspect) / 2 + dx,
              y = ((first.y + second.y) * scale) / 2 + dy;
            const vx = (second.x - first.x) * scale * aspect,
              vy = (second.y - first.y) * scale,
              len = Math.hypot(vx, vy);
            return (
              <View
                key={a + b}
                style={{
                  position: 'absolute',
                  left: x - len / 2,
                  top: y - 1.5,
                  width: len,
                  height: 3,
                  backgroundColor: c.accent,
                  transform: [{ rotate: Math.atan2(vy, vx) + 'rad' }],
                }}
              />
            );
          })}
          {points
            .filter((p) => p.confidence > 0.55)
            .map((p) => (
              <View
                key={p.name}
                style={{
                  position: 'absolute',
                  left: dx + p.x * scale * aspect - 3,
                  top: dy + p.y * scale - 3,
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: c.text,
                }}
              />
            ))}
        </View>
        <T kind="h">{status.reps} estimated reps</T>
        <T>Landmark confidence · {Math.round(status.confidence * 100)}%</T>
        <T kind="dim">{status.feedback}</T>
      </Card>
      <Button
        active
        title={active ? 'Stop camera' : 'Start private camera check'}
        onPress={async () => {
          if (active) {
            setActive(false);
            setReady(false);
            setImage(undefined);
            setPoints([]);
            return;
          }
          setError('');
          if (!vision) {
            setError(
              'Install the native GymFlow build to use on-device vision.',
            );
            return;
          }
          try {
            if (!permission?.granted && !(await ask()).granted) {
              setError(
                'Allow camera access in device settings to start a check.',
              );
              return;
            }
            setStatus(initial);
            setPoints([]);
            setImage(undefined);
            setActive(true);
          } catch (e) {
            setError(String(e));
          }
        }}
      />
      {!!error && <T>{error}</T>}
    </Page>
  );
}
export function FormAssistant({ light = false }: { light?: boolean }) {
  return (
    <ThemeContext.Provider value={light}>
      <Form />
    </ThemeContext.Provider>
  );
}
