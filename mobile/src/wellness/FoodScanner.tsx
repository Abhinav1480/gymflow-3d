import { LiveTrace, useMotionOff } from '../LiveTrace';
import { Count } from '../Shared';
import Motion, { SlideInDown } from 'react-native-reanimated';
import { ink } from '../theme';
import { useReducedMotion, dark, useViewport } from '../design';
import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Animated,
  Image,
  Linking,
  View,
  StyleSheet,
  Modal,
  ScrollView,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FS from 'expo-file-system/legacy';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { WebView } from 'react-native-webview';
import { ThemeContext, Button, Card, Field, Page, Row, T } from '../trainingUi';
import { imagePage } from './imagePage';
import { vision, type Label } from './camera';
import { lookupBarcode } from './barcode';
import { fields, keys, readLabel, labelFood, suggestions, type Draft } from './scanner';
import type { Food } from './model';

type Mode = 'photo' | 'barcode' | 'label';
type Props = {
  initial: Mode;
  foods: Food[];
  back: () => void;
  search: () => void;
  choose: (foods: Food[]) => void;
};
export function FoodScanner(props: Props) {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(props.initial),
    [attempt, retry] = useState(0);
  return (
    <Modal
      statusBarTranslucent={false}
      onRequestClose={props.back}
      animationType={reduced ? 'none' : 'slide'}
    >
      <ThemeContext.Provider value={false}>
        <SafeAreaView style={{ flex: 1, backgroundColor: ink.bg }}>
          <Session
            {...props}
            key={attempt}
            initial={mode}
            reset={(m) => {
              setMode(m);
              retry(attempt + 1);
            }}
          />
        </SafeAreaView>
      </ThemeContext.Provider>
    </Modal>
  );
}
function Session({
  initial: mode,
  foods,
  back,
  search,
  choose,
  reset,
}: Props & { reset: (m: Mode) => void }) {
  const reduced = useReducedMotion(),
    { height, width } = useViewport();
  const landscape = width > height;
  const [permission, ask, refresh] = useCameraPermissions(),
    cam = useRef<CameraView>(null),
    web = useRef<WebView>(null);
  useEffect(() => {
    const change = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh().catch(() => {});
    });
    return () => change.remove();
  }, [refresh]);
  const [ready, setReady] = useState(false),
    [loaded, setLoaded] = useState(false),
    [torch, flash] = useState(false);
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [code, setCode] = useState('');
  const [draft, edit] = useState<Draft>(),
    [raw, setRaw] = useState(''),
    [thumb, setThumb] = useState('');
  const [matches, setMatches] = useState<Food[]>(),
    [picked, pick] = useState<Food[]>([]),
    [query, type] = useState('');
  const lock = useRef(false),
    live = useRef(true),
    line = useRef(new Animated.Value(0)).current;
  const quiet = useMotionOff();
  const source = useMemo(
    () => ({ html: mode === 'barcode' ? '' : imagePage(mode === 'label') }),
    [mode],
  );
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence(
        [1, 0].map((toValue) =>
          Animated.timing(line, {
            toValue,
            duration: 1550,
            useNativeDriver: true,
          }),
        ),
      ),
    );
    if (!reduced && !quiet && busy) loop.start();
    else line.setValue(0);
    return () => {
      loop.stop();
    };
  }, [reduced, busy, quiet]);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => {
      live.current = false;
      setBusy(false);
      fail('Taking too long. Try a smaller image or search offline.');
    }, 45000);
    return () => clearTimeout(timer);
  }, [busy]);
  function start() {
    lock.current = true;
    setBusy(true);
    void Haptics.selectionAsync().catch(() => {});
  }
  function problem(e: unknown) {
    if (live.current) {
      setBusy(false);
      fail(e instanceof Error ? e.message : 'Scan failed. Please retry.');
    }
  }
  async function barcode(n: string) {
    if (lock.current || !live.current) return;
    start();
    try {
      const food = foods.find((f) => f.id === 'barcode-' + n) ?? (await lookupBarcode(n));
      if (live.current) choose([food]);
    } catch (e) {
      problem(e);
    }
  }
  async function capture() {
    if (!cam.current || lock.current) return;
    start();
    try {
      const frame = await cam.current.takePictureAsync({
        base64: true,
        quality: 0.85,
        shutterSound: false,
      });
      if (!frame) throw Error('Wait for the camera to focus.');
      await FS.deleteAsync(frame.uri, { idempotent: true });
      if (!frame.base64) throw Error('No image captured.');
      web.current?.injectJavaScript(
        "processPhoto('data:image/jpeg;base64," + frame.base64 + "');true;",
      );
    } catch (e) {
      problem(e);
    }
  }
  async function receive(message: string) {
    if (!live.current) return;
    try {
      const r = JSON.parse(message);
      if (r.ready) return setLoaded(true);
      if (r.busy) {
        if (!lock.current) start();
        return;
      }
      if (r.error) throw Error(r.error);
      if (r.thumb) return setThumb('data:image/jpeg;base64,' + r.thumb);
      if (typeof r.text === 'string') {
        if (!r.text.trim())
          throw Error('No text found. Fill the frame with a well-lit English label.');
        setRaw('OCR confidence ' + r.score + '% · Check against the package\n' + r.text);
        edit(readLabel(r.text));
      } else if (r.images) {
        if (!vision || !FS.cacheDirectory)
          throw Error('Photo matching needs the installed Android app.');
        const labels: Label[] = [];
        for (const data of r.images) {
          if (!live.current) return;
          const uri = FS.cacheDirectory + randomUUID() + '.jpg';
          try {
            await FS.writeAsStringAsync(uri, data, {
              encoding: FS.EncodingType.Base64,
            });
            labels.push(...(await vision.labels(uri)));
          } finally {
            await FS.deleteAsync(uri, { idempotent: true });
          }
        }
        if (!live.current) return;
        const hits: Food[] = suggestions(labels).flatMap((s) => {
          const food = foods.find((f) => f.id === s.id);
          return food
            ? [
                {
                  ...food,
                  scanNote:
                    s.label + ' · ' + Math.round(s.confidence * 100) + '% category confidence',
                },
              ]
            : [];
        });
        for (const f of foods) {
          const l = labels.find(
            (l) =>
              /^(biscuits?|cookies?|chocolate|bread|snacks?|biryani|paneer|juice|soda|chips|cake|pizza)$/i.test(
                l.name,
              ) && f.name.toLowerCase().includes(l.name.toLowerCase()),
          );
          if (l && !hits.some((h) => h.id === f.id))
            hits.push({
              ...f,
              scanNote:
                l.name +
                ' · ' +
                Math.round(l.confidence * 100) +
                '% category only · verify product',
            });
        }
        setRaw(
          [
            ...new Set(
              labels
                .filter((l) =>
                  /food|fruit|vegetable|drink|bread|snack|rice|cuisine|dish|meat|egg|dairy|dessert|chocolate|milk|chicken|apple|banana|cookie|biscuit/i.test(
                    l.name,
                  ),
                )
                .sort((a, b) => b.confidence - a.confidence)
                .filter((l, i, a) => a.findIndex((v) => v.name === l.name) === i)
                .map((l) => l.name + ' ' + Math.round(l.confidence * 100) + '%'),
            ),
          ]
            .slice(0, 6)
            .join(' · '),
        );
        setMatches(hits);
      }
      setBusy(false);
      void Haptics.selectionAsync().catch(() => {});
    } catch (e) {
      problem(e);
    }
  }
  function toggle(f: Food) {
    pick((items) =>
      items.some((p) => p.id === f.id)
        ? items.filter((p) => p.id !== f.id)
        : [...items, { ...f, scanNote: f.scanNote || 'Photo - manually identified' }],
    );
  }
  const actions = (
    <Row>
      <Button title="Retry" onPress={() => reset(mode)} />
      <Button title="Search foods" onPress={search} />
      <Button title="Close" onPress={back} />
    </Row>
  );
  if (matches || draft || error)
    return (
      <Motion.View style={{ flex: 1 }} entering={quiet ? undefined : SlideInDown.duration(265)}>
        <Page>
          {actions}
          {thumb ? (
            <Image source={{ uri: thumb }} resizeMode="contain" style={{ height: 170 }} />
          ) : null}
          {!!error && <T>{error}</T>}
          {matches && (
            <Card>
              {picked.map((food) => (
                <View key={food.id}>
                  <T>
                    {food.name} · per 100 {food.unit ?? 'g'}
                  </T>
                  <Row>
                    {(['protein', 'fiber', 'carbs', 'fat'] as const).map((k) =>
                      food.per100[k] != null ? (
                        <Count
                          key={k}
                          style={{ fontSize: 18 }}
                          value={food.per100[k]!}
                          suffix={'g ' + k}
                        />
                      ) : null,
                    )}
                  </Row>
                </View>
              ))}
              <T kind="h">{matches.length ? 'Check each food' : 'No exact food match'}</T>
              <T kind="dim">{raw || 'No reliable visual category. Choose the items below.'}</T>
              <T>
                Select foods you recognize. For a specific brand, scan its barcode or printed label.
              </T>
              <Field placeholder="Search foods and recipes" value={query} onChangeText={type} />
              {!query && (
                <>
                  <T kind="dim">Add by hand</T>
                  <Row>
                    {Object.entries({
                      '168935': 'Rice',
                      '172421': 'Dal',
                      '171844': 'Roti',
                      '171284': 'Curd',
                      '171477': 'Chicken',
                      '173424': 'Egg',
                      idli: 'Idli',
                      dosa: 'Dosa',
                      sambar: 'Sambar',
                    }).map(([id, title]) => {
                      const food = foods.find((f) => f.id === id);
                      return food ? (
                        <Button
                          key={id}
                          title={title}
                          active={picked.some((p) => p.id === id)}
                          onPress={() => toggle(food)}
                        />
                      ) : null;
                    })}
                  </Row>
                </>
              )}
              {Array.from(
                new Map(
                  [
                    ...picked,
                    ...matches,
                    ...foods
                      .filter((f) => query && f.name.toLowerCase().includes(query.toLowerCase()))
                      .slice(0, 12),
                  ].map((f) => [f.id, f]),
                ).values(),
              ).map((f) => {
                const active = picked.some((p) => p.id === f.id);
                return (
                  <View key={f.id}>
                    <Button
                      active={active}
                      title={(active ? '✓ ' : '') + f.name}
                      onPress={() => toggle(f)}
                    />
                    {!!f.scanNote && <T kind="dim">{f.scanNote}</T>}
                  </View>
                );
              })}
              <Button
                primary
                disabled={!picked.length}
                title={'Review portions · ' + picked.length}
                onPress={() => choose(picked)}
              />
            </Card>
          )}
          {draft && (
            <Card>
              <T kind="h">Check the label</T>
              <T>{raw}</T>
              <Field
                placeholder="Product and brand"
                value={draft.name}
                onChangeText={(name) => edit({ ...draft, name })}
              />
              <T>{draft.basis ? 'Reference column' : 'Choose one column and enter its values'}</T>
              <Row>
                {['100 g', 'Serving'].map((basis) => (
                  <Button
                    key={basis}
                    title={'Per ' + basis}
                    active={draft.basis === basis}
                    onPress={() =>
                      edit({
                        ...draft,
                        basis,
                        values: basis === draft.basis ? draft.values : {},
                      })
                    }
                  />
                ))}
              </Row>
              <Field
                placeholder="Serving weight (g)"
                value={draft.serving}
                keyboardType="decimal-pad"
                onChangeText={(serving) => edit({ ...draft, serving })}
              />
              {keys.map((k) => (
                <View key={k}>
                  <T>
                    {fields[k]} ({k === 'sodium' ? 'mg' : 'g'})
                  </T>
                  <Field
                    keyboardType="decimal-pad"
                    placeholder="Unknown"
                    value={draft.values[k] ?? ''}
                    onChangeText={(v) => edit({ ...draft, values: { ...draft.values, [k]: v } })}
                  />
                </View>
              ))}
              <Field
                placeholder="Ingredients"
                multiline
                value={draft.ingredients}
                onChangeText={(ingredients) => edit({ ...draft, ingredients })}
              />
              <Field
                placeholder="Declared allergens"
                multiline
                value={draft.allergens}
                onChangeText={(allergens) => edit({ ...draft, allergens })}
              />
              <T>Check allergens on the original package. Scans may miss warnings.</T>
              {!!error && <T>{error}</T>}
              <Button
                primary
                title="Review portion"
                onPress={() => {
                  try {
                    choose([
                      {
                        ...labelFood(draft, 'label-' + randomUUID()),
                        scanNote: 'English label · ' + raw.split(' · ')[0],
                      },
                    ]);
                  } catch (e) {
                    problem(e);
                  }
                }}
              />
            </Card>
          )}
          <Row>
            <Button title="Scan barcode" onPress={() => reset('barcode')} />
            <Button title="Scan label" onPress={() => reset('label')} />
          </Row>
        </Page>
      </Motion.View>
    );
  const viewfinder = (
    <View
      style={{
        flex: 1,
        minHeight: landscape ? 130 : Math.min(260, height * 0.28),
        justifyContent: 'center',
        padding: permission?.granted ? 26 : 12,
      }}
    >
      {permission?.granted ? (
        <View
          style={{
            height: '85%',
            borderWidth: 1,
            borderColor: ink.chart,
            borderRadius: 26,
            overflow: 'hidden',
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                top: i < 2 ? 0 : undefined,
                bottom: i >= 2 ? 0 : undefined,
                left: i % 2 ? undefined : 0,
                right: i % 2 ? 0 : undefined,
                width: 42,
                height: 42,
                borderColor: ink.signal,
                borderTopWidth: i < 2 ? 4 : 0,
                borderBottomWidth: i >= 2 ? 4 : 0,
                borderLeftWidth: i % 2 ? 0 : 4,
                borderRightWidth: i % 2 ? 4 : 0,
                opacity: line.interpolate({ inputRange: [0, 1], outputRange: [1, 0.62] }),
              }}
            />
          ))}
          {busy && (
            <Animated.View
              style={{
                transform: [
                  { translateY: line.interpolate({ inputRange: [0, 1], outputRange: [12, 124] }) },
                ],
              }}
            >
              <LiveTrace label="Analysing image" fraction={1} height={14} stroke={2} />
            </Animated.View>
          )}
        </View>
      ) : (
        <Card>
          <T kind="h">
            {mode === 'label'
              ? 'Read a nutrition label'
              : mode === 'barcode'
                ? 'Scan a barcode'
                : 'Scan a meal'}
          </T>
          <T kind="dim">
            {mode === 'barcode'
              ? 'Allow the camera or type the code below.'
              : 'Use your camera, choose a photo or search foods by name. Images stay on your phone.'}
          </T>
          <Button
            primary
            icon="camera"
            title={permission?.canAskAgain === false ? 'Open camera settings' : 'Allow camera'}
            onPress={() =>
              permission?.canAskAgain === false
                ? void Linking.openSettings()
                : void ask().catch(problem)
            }
          />
        </Card>
      )}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: dark.bg }}>
      {permission?.granted && (
        <CameraView
          ref={cam}
          style={StyleSheet.absoluteFill}
          enableTorch={torch}
          onCameraReady={() => setReady(true)}
          onMountError={(e) => fail(e.message)}
          barcodeScannerSettings={{
            barcodeTypes: ['ean8', 'ean13', 'upc_a', 'upc_e', 'itf14'],
          }}
          onBarcodeScanned={mode === 'barcode' ? (e) => void barcode(e.data) : undefined}
        />
      )}
      <View style={{ flex: 1, flexDirection: landscape ? 'row' : 'column' }}>
        {landscape && viewfinder}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={panel}>
            <Row>
              <Button title="Close" icon="x" onPress={back} />
              <Button
                disabled={!permission?.granted}
                title={torch ? 'Flash off' : 'Flash on'}
                onPress={() => flash(!torch)}
              />
              <Button title="Search" onPress={search} />
            </Row>
            <Row>
              {(['photo', 'barcode', 'label'] as const).map((m) => (
                <Button
                  key={m}
                  active={mode === m}
                  title={{ photo: 'Plate', barcode: 'Barcode', label: 'Label' }[m]}
                  onPress={() => reset(m)}
                />
              ))}
            </Row>
          </View>
          {!landscape && viewfinder}
          <View style={panel}>
            {(permission?.granted || mode === 'barcode') && (
              <T>
                {mode === 'barcode'
                  ? 'Point at the code. Only its digits go to Open Food Facts.'
                  : mode === 'label'
                    ? 'Fill the frame with the English nutrition panel.'
                    : 'Show the whole plate. Images stay on this device.'}
              </T>
            )}
            {mode === 'barcode' ? (
              <>
                <Field
                  keyboardType="number-pad"
                  value={code}
                  placeholder="Enter barcode"
                  onChangeText={setCode}
                />
                <Button
                  primary
                  disabled={!code.trim()}
                  title="Look up"
                  onPress={() => void barcode(code.trim())}
                />
              </>
            ) : (
              <>
                <Button
                  primary
                  disabled={!permission?.granted || !ready || !loaded}
                  title={mode === 'photo' ? 'Identify foods' : 'Read label'}
                  onPress={capture}
                />
                <View
                  style={{
                    height: 50,
                    backgroundColor: dark.raised,
                    justifyContent: 'center',
                    overflow: 'hidden',
                    borderRadius: 12,
                  }}
                >
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      alignSelf: 'center',
                      zIndex: 2,
                      backgroundColor: dark.raised,
                      width: '100%',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 50,
                    }}
                  >
                    <T style={{ color: dark.ink }}>Choose from gallery</T>
                  </View>
                  <WebView
                    style={{ backgroundColor: 'transparent' }}
                    containerStyle={{ backgroundColor: 'transparent' }}
                    source={source}
                    ref={web}
                    originWhitelist={['*']}
                    onShouldStartLoadWithRequest={(r) =>
                      r.url === 'about:blank' || r.url.startsWith('data:text/html')
                    }
                    onMessage={(e) => void receive(e.nativeEvent.data)}
                    onError={() => fail('Image reader unavailable. Please retry.')}
                    onRenderProcessGone={() => fail('Image too large. Try a smaller image.')}
                  />
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </View>
      {busy && (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: ink.scrim,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
            },
          ]}
        >
          <ActivityIndicator size="large" color={ink.signal} />
          <T>
            {mode === 'label'
              ? 'Reading label…'
              : mode === 'barcode'
                ? 'Finding product…'
                : 'Checking the plate…'}
          </T>
          <Button title="Cancel" onPress={back} />
        </View>
      )}
    </View>
  );
}
const panel = { backgroundColor: dark.bg, padding: 12, gap: 9 };
