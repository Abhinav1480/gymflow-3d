import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Body, Button, Field, Label, Page, usePalette } from './ui';
import { useSteps } from './StepCounter';
import { total, week } from './stepModel';
import { useLocale } from './language';

function useReducedMotion() {
  const [reduced, reduce] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(reduce);
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      reduce,
    );
    return () => sub.remove();
  }, []);
  return reduced;
}

function Dial({
  size,
  value,
  running,
  reduced,
  caption,
}: {
  size: number;
  value: number;
  running: boolean;
  reduced: boolean;
  caption: string;
}) {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced || !running) {
      spin.setValue(0);
      pulse.setValue(0);
      return;
    }
    const orbit = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 12500,
        useNativeDriver: true,
        easing: Easing.linear,
        isInteraction: false,
      }),
    );
    const glow = Animated.loop(
      Animated.sequence(
        [1, 0].map((toValue) =>
          Animated.timing(pulse, {
            toValue,
            duration: 1150,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.sin),
            isInteraction: false,
          }),
        ),
      ),
    );
    orbit.start();
    glow.start();
    return () => {
      orbit.stop();
      glow.stop();
    };
  }, [running, reduced]);
  useEffect(() => {
    if (reduced) return;
    beat.setValue(0.92);
    const bounce = Animated.spring(beat, {
      toValue: 1,
      useNativeDriver: true,
      friction: 6,
      tension: 130,
      isInteraction: false,
    });
    bounce.start();
    return () => bounce.stop();
  }, [value, reduced]);
  const lime = '#c2ff39';
  return (
    <View
      style={{
        width: size,
        height: size,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: size * 0.87,
          height: size * 0.87,
          borderRadius: size,
          backgroundColor: '#b9fa3b',
          opacity: pulse.interpolate({
            inputRange: [0, 1],
            outputRange: [0.06, 0.2],
          }),
          transform: [
            {
              scale: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.11],
              }),
            },
          ],
        }}
      />
      <LinearGradient
        colors={['#23291d', '#10130f', '#0d0f10']}
        style={{
          width: size * 0.8,
          height: size * 0.8,
          borderRadius: size,
          borderColor: '#394330',
          borderWidth: 1,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View
          style={{
            transform: [
              {
                translateY: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -4],
                }),
              },
            ],
          }}
        >
          <Ionicons name="footsteps" size={size * 0.115} color={lime} />
        </Animated.View>
        <Animated.Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            maxWidth: '90%',
            fontSize: size * 0.205,
            color: '#f9fff2',
            fontWeight: '900',
            letterSpacing: -1.8,
            fontVariant: ['tabular-nums'],
            transform: [{ scale: beat }],
          }}
        >
          {value.toLocaleString()}
        </Animated.Text>
        <Text
          style={{
            color: '#b4c2ac',
            fontWeight: '700',
            fontSize: 11,
            letterSpacing: 1.7,
          }}
        >
          {caption}
        </Text>
      </LinearGradient>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size,
          height: size,
          transform: [
            {
              rotate: spin.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '360deg'],
              }),
            },
          ],
        }}
      >
        {Array.from({ length: 60 }, (_, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              height: size,
              left: size / 2 - 1,
              transform: [{ rotate: (i * 6 + 'deg') as `${number}deg` }],
            }}
          >
            <View
              style={{
                width: i % 5 ? 2 : 3,
                height: i % 5 ? 7 : 14,
                borderRadius: 2,
                backgroundColor:
                  i < 8 || i === 30 ? lime : i % 5 ? '#414937' : '#8f9c84',
                opacity: i < 8 ? 1 - i * 0.075 : 1,
              }}
            />
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

function Bar({
  fraction,
  reduced,
  selected,
}: {
  fraction: number;
  reduced: boolean;
  selected: boolean;
}) {
  const rise = useRef(new Animated.Value(0)).current,
    c = usePalette();
  useEffect(() => {
    const animation = Animated.timing(rise, {
      toValue: fraction,
      duration: reduced ? 0 : 400,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [fraction, reduced]);
  return (
    <View
      style={{
        backgroundColor: c.line,
        height: 58,
        width: 16,
        borderRadius: 10,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={{
          height: 58,
          borderRadius: 10,
          backgroundColor: selected ? c.accent : c.muted,
          transform: [
            {
              translateY: rise.interpolate({
                inputRange: [0, 1],
                outputRange: [58, 0],
              }),
            },
          ],
        }}
      />
    </View>
  );
}

export function StepsScreen() {
  const { log, status, busy, hardware, select, warning, setManual, reload } =
    useSteps();
  const c = usePalette(),
    reduced = useReducedMotion(),
    locale = useLocale();
  const { width, height } = useWindowDimensions();
  const [chosen, choose] = useState(''),
    [edit, setEdit] = useState<string | null>(null);
  useEffect(() => { setEdit(null); }, [log.day]);
  const days = week(),
    key = days.includes(chosen) ? chosen : log.day;
  const today = key === log.day,
    row = log.days[key] ?? { sensor: 0, manual: 0, motion: 0 };
  const running = status === 'counting' || status === 'waiting';
  const motion = log.mode === 'motion' || (log.mode === 'off' && !hardware);
  const sums = days.map((d) => (log.days[d] ? total(log.days[d]) : 0));
  const peak = Math.max(1, ...sums);
  const date = new Date(key).toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const mode = motion ? 'motion' : 'sensor';
  const canRead = Platform.OS === 'android';
  const action =
    status === 'error'
      ? 'Reload steps'
      : status === 'unavailable'
        ? 'Retry tracking'
        : status === 'connecting'
          ? 'Connecting…'
          : running
            ? 'Pause tracking'
            : status === 'denied'
              ? 'Allow physical activity'
              : motion
                ? 'Start motion estimate'
                : 'Start counting';
  const caption = {
    loading: 'Loading',
    off: 'Paused',
    connecting: 'Connecting',
    waiting: 'Waiting for steps',
    counting: motion ? 'Motion estimate' : 'Step sensor',
    denied: 'Permission needed',
    unavailable: 'No readings',
    error: 'Storage unavailable',
  }[status];
  function run() {
    void Haptics.selectionAsync().catch(() => {});
    if (status === 'error') {
      reload();
      return;
    }
    void select(running ? 'off' : mode);
  }
  if (status === 'loading' || status === 'error')
    return (
      <Page>
        <Label>STEPS</Label>
        <Body>
          {status === 'error'
            ? 'Your saved steps could not be opened.'
            : 'Opening steps…'}
        </Body>
        {status === 'error' && <Button title="Retry" onPress={reload} />}
      </Page>
    );
  return (
    <Page>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 30,
            fontWeight: '900',
            letterSpacing: -1,
            color: c.ink,
          }}
        >
          Steps
        </Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 7,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 22,
            backgroundColor: c.surface,
          }}
        >
          <View
            style={{
              width: 7,
              height: 7,
              borderRadius: 5,
              backgroundColor: running ? '#92d829' : c.muted,
            }}
          />
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>
            {caption}
          </Text>
        </View>
      </View>
      <LinearGradient
        colors={['#161b15', '#090b0b', '#171a18']}
        style={{ borderRadius: 28, padding: 16, gap: 16 }}
      >
        <Dial
          size={Math.min(306, width - 80, Math.max(218, height * 0.345))}
          value={total(row)}
          caption={today ? 'STEPS TODAY' : date.toUpperCase()}
          running={today && running}
          reduced={reduced}
        />
        {!today ? (
          <Button
            title="Back to today"
            icon="arrow-right"
            onPress={() => {
              choose('');
              setEdit(null);
            }}
          />
        ) : (
          canRead && (
            <Button
              title={action}
              icon={
                running
                  ? 'pause'
                  : status === 'unavailable'
                    ? 'refresh-cw'
                    : 'play'
              }
              disabled={busy || status === 'connecting'}
              onPress={run}
            />
          )
        )}
        <Text
          style={{
            color: '#c3c9c1',
            fontSize: 13,
            lineHeight: 18,
            textAlign: 'center',
          }}
        >
          {!today
            ? log.days[key] ? 'This day is saved on your phone.' : 'No steps were recorded on this day.'
            : !canRead
              ? 'Enter steps from your phone or watch below.'
              : status === 'denied'
                ? 'Allow Physical activity in Android settings, then try again.'
                : status === 'unavailable'
                  ? motion
                    ? 'No motion data received. Try again or enter a count below.'
                    : 'The step sensor did not start. Try the motion estimate below.'
                  : motion
                    ? 'Carry your phone while walking. Keep GYMFLOW open and the screen on. Counting begins after three rhythmic steps.'
                    : status === 'waiting'
                      ? 'Walk with your phone. Android may send the first reading after several steps.'
                      : 'Uses the Android step sensor. Counts can arrive in batches. Background coverage varies by phone.'}
        </Text>
      </LinearGradient>
      {status === 'denied' && (
        <Button
          secondary
          title="Android settings"
          onPress={() => void Linking.openSettings()}
        />
      )}
      {canRead && hardware && status !== 'denied' && (
        <Button
          secondary
          disabled={busy}
          title={
            motion ? 'Use Android step sensor' : 'Use motion estimate instead'
          }
          onPress={() => void select(motion ? 'sensor' : 'motion')}
        />
      )}
      {status === 'unavailable' && log.mode !== 'off' && (
        <Button
          secondary
          title="Turn tracking off"
          onPress={() => void select('off')}
        />
      )}
      {!!warning && <Body>{warning}</Body>}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Label>LAST 7 DAYS</Label>
        <Text style={{ color: c.muted, fontSize: 13 }}>{date}</Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        {days.map((day, i) => (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected: key === day }}
            accessibilityLabel={day + ', ' + sums[i] + ' steps'}
            onPress={() => {
              choose(day === log.day ? '' : day);
              setEdit(null);
              void Haptics.selectionAsync().catch(() => {});
            }}
            style={{
              flex: 1,
              alignItems: 'center',
              gap: 8,
              borderRadius: 14,
              backgroundColor: key === day ? c.surface : 'transparent',
              paddingVertical: 10,
            }}
          >
            <Bar
              fraction={sums[i] / peak}
              reduced={reduced}
              selected={key === day}
            />
            <Text
              style={{
                color: key === day ? c.ink : c.muted,
                fontWeight: '700',
                fontSize: 12,
              }}
            >
              {new Date(day).toLocaleDateString(locale, { weekday: 'short' })}
            </Text>
          </Pressable>
        ))}
      </View>
      <View
        style={{
          backgroundColor: c.surface,
          padding: 16,
          borderRadius: 20,
          gap: 12,
        }}
      >
        <Label>{today ? 'TODAY’S SOURCES' : date.toUpperCase()}</Label>
        {(['sensor', 'motion', 'manual'] as const).map((src, i) => (
          <View
            key={src}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
          >
            <Feather
              name={(['smartphone', 'activity', 'edit-3'] as const)[i]}
              color={c.muted}
              size={17}
            />
            <Text style={{ flex: 1, color: c.ink, fontWeight: '600' }}>
              {['Phone sensor', 'Motion estimate', 'Manual steps'][i]}
            </Text>
            <Text style={{ color: c.ink, fontWeight: '800' }}>
              {row[src].toLocaleString()}
            </Text>
          </View>
        ))}
      </View>
      {today &&
        (edit === null ? (
          <Button
            secondary
            title={row.manual ? 'Edit manual steps' : 'Add steps manually'}
            icon="edit-3"
            onPress={() => setEdit(row.manual ? String(row.manual) : '')}
          />
        ) : (
          <>
            <Body>
              Enter only steps missed by this phone. This replaces today’s
              manual entry. Enter 0 to remove it.
            </Body>
            <Field
              value={edit}
              maxLength={6}
              keyboardType="number-pad"
              onChangeText={setEdit}
              placeholder="Manual steps"
            />
            <Button
              title="Save manual steps"
              disabled={!/^\d{1,6}$/.test(edit)}
              onPress={() => {
                setManual(Number(edit), key);
                setEdit(null);
              }}
            />
            <Button secondary title="Cancel" onPress={() => setEdit(null)} />
          </>
        ))}
      <Body>
        Step history stays on this device. Motion estimates can miss steps or
        count other movement.
      </Body>
    </Page>
  );
}
