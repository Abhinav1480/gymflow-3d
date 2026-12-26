import { useViewport, useReducedMotion, Target, dark, IconKey, Action } from './design';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useLocale, useTranslate } from './language';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { pickableRegions, regionFamilies } from './trainer/regions';
import { matchesMuscle } from './catalogDetails';
import { exercises } from './exerciseCatalog';
import { routines, trainerId } from './trainer/routines';

import { controls } from './trainer/controls';
export { TRAINER_EXERCISES, hasTrainerAnimation } from './trainer/routines';

type Props = {
  exercise?: string;
  compact?: boolean;
  explorer?: boolean;
  onMuscleSelect?: (muscle: string) => void;
};
const functions: Record<string, string> = {
  Chest: 'Brings your arms across your chest.',
  'Upper chest': 'Helps raise the arm and press forward.',
  'Front deltoids': 'Lift your arms forward.',
  'Side deltoids': 'Lift your arms out to the sides.',
  'Rear deltoids': 'Draw your arms back.',
  Trapezius: 'Moves and stabilizes the shoulder blades.',
  'Latissimus dorsi': 'Pulls the upper arm down and back.',
  'Upper back': 'Draws the shoulder blades together.',
  'Lower back': 'Supports and extends the spine.',
  Biceps: 'Bend the elbow and turn the palm upward.',
  Triceps: 'Straighten the elbow.',
  Forearms: 'Control grip and wrist motion.',
  Abdominals: 'Brace the trunk and flex the spine.',
  Obliques: 'Rotate and stabilize the trunk.',
  Glutes: 'Extend the hip and steady the pelvis.',
  Quadriceps: 'Straighten the knee.',
  Hamstrings: 'Bend the knee and help extend the hip.',
  Calves: 'Raise the heel and assist push-off.',
};
const muscles: readonly string[] = pickableRegions;
const catalogById = new Map(exercises.map((e) => [e.id, e]));
function regionsFor(id: string, family: string) {
  const options = regionFamilies[family] ?? [family],
    exercise = catalogById.get(id);
  const found = exercise ? options.filter((r) => matchesMuscle(exercise, r)) : [];
  return found.length ? found : options;
}
const theme = {
  lime: dark.signal,
  ink: dark.bg,
  text: dark.ink,
  muted: dark.muted,
  edge: dark.raised,
};
function Button({
  text,
  label,
  active = false,
  onPress,
}: {
  text: string;
  label?: string;
  active?: boolean;
  onPress: () => void;
}) {
  const tr = useTranslate();
  return (
    <Target
      accessibilityRole="button"
      accessibilityLabel={tr(label ?? text)}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [s.button, active && s.active, pressed && { opacity: 0.66 }]}
    >
      <Text style={[s.buttonText, active && { color: theme.lime }]}>{tr(text)}</Text>
    </Target>
  );
}
export default function Trainer(props: Props) {
  return <TrainerPanel key={String(props.exercise) + String(props.explorer)} {...props} />;
}
function TrainerPanel({ exercise, compact = false, explorer = false, onMuscleSelect }: Props) {
  const tr = useTranslate();
  const { height: screenHeight, width: screenWidth, fontScale } = useViewport();
  const landscape = screenWidth > screenHeight && screenWidth >= 540;
  const narrow = screenWidth / fontScale < 375;
  const reduced = useReducedMotion();
  const scrubWidth = useRef(1);
  const [query, setQuery] = useState(''),
    [limit, setLimit] = useState(24),
    [panMode, setPanMode] = useState(false);
  const locale = useLocale();
  const [chosen, setChosen] = useState(exercise ? trainerId(exercise) : 'squat');
  const [body, setBody] = useState(explorer && !exercise);
  const [fullscreen, setFullscreen] = useState(false);
  const [library, setLibrary] = useState(false);
  const matches = useMemo(
    () =>
      library
        ? routines.filter((r) =>
            (r[1] + ' ' + tr(r[1]) + ' ' + tr(r[2]))
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
          )
        : [],
    [library, query, locale],
  );
  const [gear, setGear] = useState(''),
    [indexOpen, indexTo] = useState(false);
  const [muscle, setMuscle] = useState(explorer && !exercise ? 'Chest' : '');
  const [sheet, showSheet] = useState(false),
    [angle, view] = useState('front');
  function camera(key: string) {
    view(key === 'reset' ? 'front' : key);
    command('camera', key);
    void Haptics.selectionAsync().catch(() => {});
  }
  const [cameraTools, setCameraTools] = useState(false);
  const [overlay, setOverlay] = useState(true);
  const [playing, setPlaying] = useState(!body);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [phase, setPhase] = useState(0);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [rev, reload] = useState(0);
  const cursor = useRef(0),
    web = useRef<WebView>(null);
  const selected = routines.find((r) => r[0] === chosen);
  const config = useMemo(
    () => ({
      id: body ? 'map' : chosen,
      primary: body ? '' : selected?.[2] || '',
      secondary: body ? '' : selected?.[3] || '',
      primaryRegions: body ? [] : regionsFor(chosen, selected?.[2] || ''),
      secondaryRegions: body ? [] : regionsFor(chosen, selected?.[3] || ''),
      explorer: body,
    }),
    [body, chosen, selected],
  );
  const related = useMemo(
    () =>
      muscle
        ? routines.filter((r) => {
            const e = catalogById.get(r[0]);
            return e && matchesMuscle(e, muscle);
          })
        : [],
    [muscle],
  );
  const source = useMemo(
    () => ({
      html:
        '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/><style>*{margin:0}html,body,canvas{width:100%;height:100%;overflow:hidden;background:#030405}canvas{display:block;touch-action:none}</style></head><body><canvas aria-label="Articulated 3D human"></canvas><script>try{const cfg=' +
        JSON.stringify(config) +
        ';' +
        (require('./trainer/stage') as typeof import('./trainer/stage')).stage +
        controls +
        '}catch(e){window.ReactNativeWebView.postMessage(JSON.stringify({type:"error",value:"3D rendering is unavailable on this device."}))}</script></body></html>',
    }),
    [],
  );
  const command = (key: string, value: unknown = null) =>
    web.current?.injectJavaScript(
      'window.command && window.command(' +
        JSON.stringify(key) +
        ',' +
        JSON.stringify(value) +
        ');true;',
    );
  useEffect(() => {
    command('reduced', reduced);
  }, [reduced]);
  useEffect(() => {
    command('scene', config);
    if (body && muscle) command('select', muscle);
  }, [config]);
  const seek = (value: number) => {
    cursor.current = value;
    setPhase(value);
    setPlaying(false);
    command('seek', value);
  };
  const selectMuscle = (name: string) => {
    setGear('');
    indexTo(false);
    showSheet(!body);
    view('');
    void Haptics.selectionAsync().catch(() => {});
    setMuscle(name);
    setOverlay(true);
    command('select', name);
    command('focus', name);
  };
  const receive = (e: WebViewMessageEvent) => {
    let m: { type: string; value: unknown };
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (m.type === 'phase' && typeof m.value === 'number') {
      cursor.current = m.value;
      setPhase(m.value);
    }
    if (m.type === 'playing') setPlaying(Boolean(m.value));
    if (m.type === 'muscle' && muscles.includes(String(m.value))) selectMuscle(String(m.value));
    if (m.type === 'error') setError(String(m.value));
    if (m.type === 'ready') {
      setPending(false);
      command('reduced', reduced);
      command('scene', config);
      command('panMode', panMode);
      command('seek', cursor.current);
      command('speed', speed);
      command('loop', loop);
      command('overlay', overlay);
      if (muscle && overlay) command('select', muscle);
      if (body && angle === '') command('focus', muscle);
      else if (body && angle !== 'front') command('camera', angle);
      command('play', playing);
    }
  };
  const change = (id: string, map: boolean) => {
    view('front');
    setChosen(id);
    setBody(map);
    setPlaying(!map);
    setOverlay(true);
    cursor.current = 0;
    setPhase(0);
    setMuscle(map ? 'Chest' : '');
    showSheet(false);
    setLibrary(false);
    setError('');
  };
  if (!selected && !body)
    return (
      <View style={s.panel}>
        <Text style={s.title}>{tr('Movement guide')}</Text>
        <Text style={s.note}>{tr('A 3D demonstration is unavailable for this exercise.')}</Text>
      </View>
    );
  const viewer = (full: boolean) => (
    <View
      style={
        body
          ? { flex: 1, overflow: 'hidden' }
          : [
              s.stage,
              { height: compact ? 288 : 360 },
              full && { height: Math.max(300, screenHeight * 0.64) },
            ]
      }
    >
      {error ? (
        <View style={s.error}>
          <Text style={s.note}>{tr(error)}</Text>
          <Button
            text="Reload viewer"
            onPress={() => {
              setPending(true);
              setError('');
              reload(rev + 1);
            }}
          />
        </View>
      ) : (
        <WebView
          key={rev}
          ref={web}
          source={source}
          style={{ backgroundColor: '#06070b', flex: 1 }}
          originWhitelist={['*']}
          allowFileAccess={false}
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          onShouldStartLoadWithRequest={(request) =>
            request.url === 'about:blank' || request.url.startsWith('data:text/html')
          }
          androidLayerType="hardware"
          javaScriptEnabled
          domStorageEnabled={false}
          scrollEnabled={false}
          onError={() => setError('The 3D viewer could not start.')}
          onRenderProcessGone={() => setError('The 3D viewer was interrupted. Reload to continue.')}
          onContentProcessDidTerminate={() =>
            setError('The 3D viewer was interrupted. Reload to continue.')
          }
          onMessage={receive}
        />
      )}
      {pending && !error && (
        <View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={[
            StyleSheet.absoluteFill,
            {
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: dark.input,
              gap: 14,
            },
          ]}
        >
          <ActivityIndicator color={dark.signal} />
          <Text style={s.note}>Preparing 3D view…</Text>
        </View>
      )}
    </View>
  );
  const sheets = (
    <>
      {body && (
        <>
          <Modal
            transparent
            visible={indexOpen}
            animationType={reduced ? 'none' : 'slide'}
            onRequestClose={() => indexTo(false)}
          >
            <View style={{ flex: 1, justifyContent: 'flex-end' }}>
              <Target style={{ flex: 1 }} onPress={() => indexTo(false)} />
              <ScrollView
                style={{
                  maxHeight: screenHeight * 0.62,
                  backgroundColor: theme.ink,
                  borderRadius: 24,
                }}
                contentContainerStyle={{ padding: 22, gap: 10 }}
              >
                <Text style={s.title}>Muscle index</Text>
                {muscles.map((m) => (
                  <Button key={m} text={m} onPress={() => selectMuscle(m)} />
                ))}
              </ScrollView>
            </View>
          </Modal>
        </>
      )}
      <Modal
        transparent
        visible={sheet && !!muscle}
        animationType={reduced ? 'none' : 'slide'}
        onRequestClose={() => showSheet(false)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Target
            accessibilityLabel="Dismiss"
            style={{ flex: 1 }}
            onPress={() => showSheet(false)}
          />
          <View
            style={{
              backgroundColor: '#191b1c',
              padding: 20,
              gap: 12,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              maxHeight: screenHeight * (landscape || fontScale > 1.2 ? 0.92 : 0.64),
            }}
          >
            <View style={s.heading}>
              <Text style={[s.title, { flex: 1 }]}>{tr(muscle)}</Text>
              <Button text="Close" onPress={() => showSheet(false)} />
            </View>
            <Text style={s.note}>{functions[muscle]}</Text>
            <ScrollView
              horizontal
              style={{ flexGrow: 0, minHeight: 46 }}
              contentContainerStyle={{ gap: 6 }}
            >
              {['', ...new Set(related.flatMap((r) => catalogById.get(r[0])?.equipment ?? []))].map(
                (g) => (
                  <Button
                    key={g}
                    text={g || 'All equipment'}
                    active={gear === g}
                    onPress={() => setGear(g)}
                  />
                ),
              )}
            </ScrollView>
            <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 22 }}>
              {related
                .filter((r) => !gear || catalogById.get(r[0])?.equipment.includes(gear))
                .map((r) => (
                  <Button key={r[0]} text={'▷  ' + tr(r[1])} onPress={() => change(r[0], false)} />
                ))}
              {!related.length && <Text style={s.note}>No demonstrations available</Text>}
              {onMuscleSelect && (
                <Button
                  text="Exercise library"
                  onPress={() => {
                    setMuscle('');
                    onMuscleSelect(muscle);
                  }}
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
  const atlas = (full: boolean) => {
    const tools = (
      <View
        style={{
          gap: 8,
          paddingHorizontal: 10,
          paddingBottom: 8,
          width: '100%',
          maxWidth: 680,
          alignSelf: 'center',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {['front', 'side', 'rear'].map((key, i) => (
            <Target
              key={key}
              accessibilityState={{ selected: key === angle }}
              onPress={() => camera(key)}
              style={{
                flex: 1,
                minHeight: 46,
                paddingVertical: 4,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                borderRadius: 14,
                backgroundColor: key === angle ? dark.tinted : 'transparent',
              }}
            >
              <Feather
                name={i === 0 ? 'user' : i === 1 ? 'rotate-cw' : 'rotate-ccw'}
                size={16}
                color={key === angle ? theme.lime : theme.muted}
              />
              <Text
                style={{
                  color: key === angle ? theme.lime : theme.text,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {tr(['Front', 'Side', 'Back'][i])}
              </Text>
            </Target>
          ))}
          <IconKey
            c={dark}
            name={overlay ? 'eye' : 'eye-off'}
            label="Toggle anatomy"
            selected={overlay}
            onPress={() => {
              if (!overlay && muscle) command('select', muscle);
              command('overlay', !overlay);
              setOverlay(!overlay);
            }}
          />
        </View>
        <View
          style={{
            padding: 10,
            flexDirection: landscape ? 'column' : 'row',
            alignItems: landscape ? 'stretch' : 'center',
            gap: 8,
            borderRadius: 20,
            backgroundColor: dark.surface,
            borderWidth: 1,
            borderColor: dark.line,
          }}
        >
          <Target
            style={{
              flex: landscape ? undefined : 1,
              minHeight: 44,
              justifyContent: 'center',
              gap: 3,
            }}
            onPress={() => indexTo(true)}
          >
            <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>
              {tr(muscle)} ⌄
            </Text>
            {(!narrow || landscape) && (
              <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 16 }}>
                {functions[muscle]}
              </Text>
            )}
          </Target>
          <Action
            c={dark}
            compact
            primary
            title={narrow ? 'Exercises' : 'Explore exercises'}
            icon="arrow-up-right"
            onPress={() => showSheet(true)}
          />
        </View>
      </View>
    );
    return (
      <View style={{ flex: 1, backgroundColor: '#06070b' }}>
        <View
          style={{
            flexDirection: 'row',
            paddingHorizontal: 10,
            alignItems: 'center',
            gap: 6,
            minHeight: 48,
          }}
        >
          <IconKey c={dark} label="Muscle index" name="layers" onPress={() => indexTo(true)} />
          <Text
            accessibilityRole="header"
            style={{
              flex: 1,
              color: theme.text,
              fontSize: narrow ? 16 : 20,
              fontWeight: '700',
              letterSpacing: -0.5,
            }}
          >
            {tr('Muscle explorer')}
          </Text>
          <IconKey
            c={dark}
            label="Reset camera"
            name="rotate-ccw"
            onPress={() => camera('reset')}
          />
          <IconKey
            c={dark}
            label={full ? 'Exit fullscreen' : 'Fullscreen'}
            name={full ? 'minimize' : 'maximize'}
            onPress={() => setFullscreen(!full)}
          />
        </View>
        <View style={{ flex: 1, flexDirection: landscape ? 'row' : 'column' }}>
          {viewer(full)}
          {landscape ? (
            <ScrollView
              style={{ maxWidth: Math.min(330, screenWidth * 0.4) }}
              contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
            >
              {tools}
            </ScrollView>
          ) : (
            tools
          )}
        </View>
        {sheets}
      </View>
    );
  };
  const panel = (full: boolean) => (
    <View
      style={[
        s.panel,
        { width: '100%', maxWidth: 840, alignSelf: 'center' },
        full && { flex: 1, borderRadius: 0 },
      ]}
    >
      <View style={s.heading}>
        <View style={{ flex: 1 }}>
          <Text style={s.kicker}>{tr(body ? 'ANATOMY ATLAS' : 'MOVEMENT STUDIO')}</Text>
          <Text style={s.title}>{tr(body ? 'Muscle explorer' : (selected?.[1] ?? ''))}</Text>
        </View>
        <Button text={full ? 'Close' : 'Expand'} onPress={() => setFullscreen(!full)} />
      </View>
      {!exercise && (
        <View style={s.row}>
          <Button
            text="Muscle map"
            active={body}
            onPress={() => {
              change(chosen, true);
              command('camera', 'reset');
            }}
          />
          <Button text="Demonstrations" active={!body} onPress={() => setLibrary(!library)} />
        </View>
      )}
      {library && (
        <View style={{ gap: 8 }}>
          <TextInput
            value={query}
            onChangeText={(v) => {
              setQuery(v);
              setLimit(24);
            }}
            style={s.search}
            placeholderTextColor={theme.muted}
            placeholder={tr('Search exercises')}
            accessibilityLabel={tr('Search exercises')}
          />
          <View style={s.row}>
            {matches.slice(0, limit).map((r) => (
              <Button key={r[0]} text={r[1]} onPress={() => change(r[0], false)} />
            ))}
          </View>
          {matches.length > limit && (
            <Button text="Show more" onPress={() => setLimit(limit + 24)} />
          )}
          {!matches.length && <Text style={s.note}>{tr('No matching exercises.')}</Text>}
        </View>
      )}
      {viewer(full)}
      <Text style={s.note}>{tr('Drag to orbit · Pinch to zoom · Tap a muscle')}</Text>
      <View style={s.row}>
        <Button text="Camera" active={cameraTools} onPress={() => setCameraTools(!cameraTools)} />
        {cameraTools &&
          ['Front', 'Side', 'Rear', 'Reset'].map((x) => (
            <Button key={x} text={x} onPress={() => command('camera', x.toLowerCase())} />
          ))}
        <Button
          text={overlay ? 'Anatomy' : 'Normal'}
          active={overlay}
          onPress={() => {
            if (!overlay && muscle) command('select', muscle);
            command('overlay', !overlay);
            setOverlay(!overlay);
          }}
        />
      </View>
      {cameraTools && (
        <View style={s.row}>
          <Button text="−" label="Zoom out" onPress={() => command('zoom', 0.85)} />
          <Button text="+" label="Zoom in" onPress={() => command('zoom', 1.18)} />
          {muscle && <Button text="Focus" onPress={() => command('focus', muscle)} />}
          <Button
            text="Pan"
            active={panMode}
            onPress={() => {
              command('panMode', !panMode);
              setPanMode(!panMode);
            }}
          />
        </View>
      )}
      {!body && selected && (
        <>
          <View
            accessibilityRole="adjustable"
            accessibilityLabel={tr('Animation position')}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(phase * 100) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) =>
              seek(
                Math.max(
                  0,
                  Math.min(1, phase + (e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05)),
                ),
              )
            }
            onLayout={(e) => {
              scrubWidth.current = e.nativeEvent.layout.width;
            }}
            onStartShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(e) =>
              seek(Math.max(0, Math.min(1, e.nativeEvent.locationX / scrubWidth.current)))
            }
            onResponderMove={(e) =>
              seek(Math.max(0, Math.min(1, e.nativeEvent.locationX / scrubWidth.current)))
            }
            style={{ height: 36, justifyContent: 'center' }}
          >
            <View pointerEvents="none" style={s.progress}>
              <View style={[s.fill, { width: (Math.round(phase * 100) + '%') as `${number}%` }]} />
            </View>
          </View>
          <View style={s.row}>
            <Button
              text={playing ? 'Pause' : 'Play'}
              active={playing}
              onPress={() => {
                command('play', !playing);
                setPlaying(!playing);
              }}
            />
            <Button
              text="Replay"
              onPress={() => {
                command('replay');
                setPlaying(true);
              }}
            />
            <Button
              text="Loop"
              active={loop}
              onPress={() => {
                command('loop', !loop);
                setLoop(!loop);
              }}
            />
            <Button
              text={speed + '×'}
              onPress={() => {
                const v = speed === 1 ? 0.5 : speed === 0.5 ? 0.75 : speed === 0.75 ? 1.5 : 1;
                command('speed', v);
                setSpeed(v);
              }}
            />
          </View>
          <View style={s.row}>
            {[0, 0.5, 1].map((t, i) => (
              <Button key={i} text={i + 1 + ' · ' + tr(selected[4 + i])} onPress={() => seek(t)} />
            ))}
          </View>
          {overlay && (
            <Text style={s.note}>
              <Text style={{ color: '#c2ff39' }}>
                {tr('Primary')} · {tr(selected[2])}
              </Text>
              {selected[3] ? (
                <Text style={{ color: '#89d9ff' }}>
                  {'   '}
                  {tr('Secondary')} · {tr(selected[3])}
                </Text>
              ) : null}
            </Text>
          )}
        </>
      )}
      {sheets}
    </View>
  );
  if (body)
    return fullscreen ? (
      <Modal
        statusBarTranslucent
        navigationBarTranslucent
        visible
        animationType={reduced ? 'none' : 'fade'}
        onRequestClose={() => setFullscreen(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#06070b' }}>{atlas(true)}</SafeAreaView>
      </Modal>
    ) : (
      atlas(false)
    );
  if ((explorer || (!compact && exercise)) && !fullscreen)
    return <ScrollView contentContainerStyle={{ padding: 12 }}>{panel(false)}</ScrollView>;
  return fullscreen ? (
    <Modal
      statusBarTranslucent
      navigationBarTranslucent
      visible
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={() => setFullscreen(false)}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.ink }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>{panel(true)}</ScrollView>
      </SafeAreaView>
    </Modal>
  ) : (
    panel(false)
  );
}
const s = StyleSheet.create({
  panel: {
    backgroundColor: theme.ink,
    borderRadius: 20,
    borderColor: theme.edge,
    borderWidth: 0,
    padding: 6,
    gap: 10,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kicker: { color: theme.lime, fontWeight: '700', fontSize: 10, letterSpacing: 1.7 },
  title: { color: theme.text, fontSize: 23, fontWeight: '700', marginTop: 4 },
  stage: { overflow: 'hidden', borderRadius: 12, backgroundColor: '#030405' },
  note: { color: theme.muted, fontSize: 13, lineHeight: 19 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  button: {
    backgroundColor: theme.edge,
    borderRadius: 14,
    paddingHorizontal: 11,
    maxWidth: '100%',
    minHeight: 44,
    justifyContent: 'center',
  },
  active: { borderColor: '#789947', backgroundColor: '#242D1F' },
  buttonText: { color: theme.text, fontSize: 13, fontWeight: '600' },
  search: {
    backgroundColor: '#202827',
    color: theme.text,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
  },
  progress: { height: 7, borderRadius: 2, overflow: 'hidden', backgroundColor: theme.edge },
  fill: { height: 7, backgroundColor: theme.lime },
  error: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
});
