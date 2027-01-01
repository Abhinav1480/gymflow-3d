import {ink} from './theme';
import { Target, useReducedMotion, useLayout, useViewport } from './design';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Linking,
  Modal,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Body, Button, Field, Label, Page, usePalette } from './ui';
import { useSteps } from './StepCounter';
import { total, week } from './stepModel';
import { useLocale } from './language';

function Dial({
  fraction,
  size,
  value,
  running,
  reduced,
  caption,
}: {
  fraction: number;
  size: number;
  value: number;
  running: boolean;
  reduced: boolean;
  caption: string;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced || !running) {
      beat.setValue(1);
      pulse.setValue(0);
      return;
    }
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

    glow.start();
    return () => {
      glow.stop();
    };
  }, [running, reduced]);
  useEffect(() => {
    if (reduced) {
      beat.setValue(1);
      return;
    }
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
  const lime = ink.signal;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={caption + ', ' + value + ' steps'}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(100 * fraction),
        text: Math.round(100 * fraction) + '% of 7-day high',
      }}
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
          backgroundColor: ink.signal,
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
        colors={[ink.silhouette, ink.bg, ink.bg]}
        style={{
          width: size * 0.8,
          height: size * 0.8,
          borderRadius: size,
          borderColor: ink.line,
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
            color: ink.ink,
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
            color: ink.muted,
            fontWeight: '700',
            fontSize: 11,
            letterSpacing: 1.1,
            textAlign: 'center',
            maxWidth: '85%',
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
                height: i % 5 ? 10 : 14,
                borderRadius: 2,
                backgroundColor:
                  i < Math.round(fraction * 60) ? lime : i % 5 ? ink.line : ink.ghost,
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
          backgroundColor: selected ? c.signal : c.chart,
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
  const { log, status, busy, resumeMode, hardware, select, warning, setManual, reload } =
    useSteps();
  const c = usePalette(),
    reduced = useReducedMotion(),
    locale = useLocale();
  const { width, height } = useViewport();
  const { small, wide } = useLayout();
  const [saved, confirm] = useState(false);

  const [chosen, choose] = useState(''),
    [edit, setEdit] = useState<string | null>(null);
  useEffect(() => {
    setEdit(null);
    confirm(false);
  }, [log.day]);
  const days = week(),
    key = days.includes(chosen) ? chosen : log.day;
  const today = key === log.day,
    row = log.days[key] ?? { sensor: 0, manual: 0, motion: 0 };
  const running = status === 'counting' || status === 'waiting';
  const motion =
    log.mode === 'motion' || (log.mode === 'off' && (!hardware || resumeMode === 'motion'));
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
              : resumeMode
                ? 'Resume tracking'
                : motion
                  ? 'Start motion estimate'
                  : 'Start counting';
  const caption = {
    loading: 'Loading',
    off: resumeMode ? 'Paused' : 'Not tracking',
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
          {status === 'error' ? 'Your saved steps could not be opened.' : 'Opening steps…'}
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
          flexWrap: 'wrap',
        }}
      >
        <Text
          style={{
            fontSize: 30,
            flexShrink: 1,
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
              backgroundColor: running ? ink.signal : c.muted,
            }}
          />
          <Text style={{ color: c.ink, fontSize: 12, fontWeight: '700' }}>{caption}</Text>
        </View>
      </View>
      <LinearGradient
        colors={[ink.silhouette, ink.bg, ink.raised]}
        style={{ borderRadius: 24, padding: 16, gap: 12, borderWidth: 1, borderColor: c.line }}
      >
        <Dial
          fraction={total(row) / peak}
          size={Math.min(wide ? 280 : 242, width - 76, Math.max(190, height * 0.275))}
          value={total(row)}
          caption={today ? 'STEPS TODAY' : date.toUpperCase()}
          running={today && running}
          reduced={reduced}
        />
        <Text style={{ textAlign: 'center', fontSize: 13, color: ink.ink, fontWeight: '600' }}>
          {sums.some(Boolean)
            ? '7-day high  ·  ' + peak.toLocaleString() + ' steps'
            : 'No steps recorded in the last 7 days'}
        </Text>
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
              icon={running ? 'pause' : status === 'unavailable' ? 'refresh-cw' : 'play'}
              disabled={busy || status === 'connecting'}
              onPress={run}
            />
          )
        )}
        <Text
          style={{
            color: ink.muted,
            fontSize: 13,
            lineHeight: 18,
            textAlign: 'center',
          }}
        >
          {!today
            ? log.days[key]
              ? 'This day is saved on your phone.'
              : 'No steps were recorded on this day.'
            : !canRead
              ? 'Enter steps from your phone or watch below.'
              : status === 'denied'
                ? 'Allow Physical activity in Android settings, then try again.'
                : status === 'unavailable'
                  ? motion
                    ? 'No motion data received. Try again or enter a count below.'
                    : 'The step sensor did not start. Try the motion estimate below.'
                  : motion
                    ? 'Keep Forge open and the screen on. Walk three steady steps to begin.'
                    : status === 'waiting'
                      ? 'Walk with your phone. Android may send the first reading after several steps.'
                      : 'Uses the Android step sensor. Counts can arrive in batches. Background coverage varies by phone.'}
        </Text>
      </LinearGradient>
      {today &&
        (edit === null ? (
          <Button
            secondary
            title={row.manual ? 'Edit manual steps' : 'Add steps manually'}
            icon="edit-3"
            onPress={() => {
              confirm(false);
              setEdit(row.manual ? String(row.manual) : '');
            }}
          />
        ) : (
          <Modal
            visible
            transparent
            animationType={reduced ? 'none' : 'fade'}
            onRequestClose={() => setEdit(null)}
          >
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ flex: 1, justifyContent: 'center', backgroundColor: ink.scrim, padding: 16 }}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                style={{
                  flexGrow: 0,
                  backgroundColor: c.surface,
                  borderRadius: 22,
                  width: '100%',
                  maxWidth: 460,
                  alignSelf: 'center',
                }}
                contentContainerStyle={{ padding: 18, gap: 12 }}
              >
                <Text
                  accessibilityRole="header"
                  style={{ fontSize: 21, fontWeight: '700', color: c.ink }}
                >
                  Manual steps
                </Text>
                <Body>
                  Enter only steps missed by this phone. This replaces today’s manual entry. Enter 0
                  to remove it.
                </Body>
                <Field
                  autoFocus
                  value={edit}
                  maxLength={6}
                  keyboardType="number-pad"
                  onChangeText={setEdit}
                  placeholder="Manual steps"
                  returnKeyType="done"
                />
                <Button
                  title="Save manual steps"
                  disabled={!/^\d{1,6}$/.test(edit)}
                  onPress={() => {
                    setManual(Number(edit), key);
                    confirm(true);
                    setEdit(null);
                  }}
                />
                <Button secondary title="Cancel" onPress={() => setEdit(null)} />
              </ScrollView>
            </KeyboardAvoidingView>
          </Modal>
        ))}
      {today && saved && !warning && (
        <Text accessibilityLiveRegion="polite" style={{ color: c.signal, fontWeight: '600' }}>
          Manual count updated
        </Text>
      )}
      {status === 'denied' && (
        <Button secondary title="Android settings" onPress={() => void Linking.openSettings()} />
      )}
      {canRead && hardware && status !== 'denied' && (
        <Button
          secondary
          disabled={busy}
          title={motion ? 'Use Android step sensor' : 'Use motion estimate instead'}
          onPress={() => void select(motion ? 'sensor' : 'motion')}
        />
      )}
      {status === 'unavailable' && log.mode !== 'off' && (
        <Button secondary title="Turn tracking off" onPress={() => void select('off')} />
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
        <Text style={{ color: c.ink, fontSize: 14, fontWeight: '700' }}>
          {sums.reduce((a, b) => a + b, 0).toLocaleString()} total
        </Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        {days.map((day, i) => (
          <Target
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected: key === day }}
            accessibilityLabel={day + ', ' + sums[i] + ' steps'}
            onPress={() => {
              choose(day === log.day ? '' : day);
              setEdit(null);
              confirm(false);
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
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontSize: 12, color: c.ink, fontWeight: '700' }}
            >
              {sums[i] ? sums[i].toLocaleString() : '–'}
            </Text>
            <Bar fraction={sums[i] / peak} reduced={reduced} selected={key === day} />
            <Text
              style={{
                color: key === day ? c.ink : c.muted,
                fontWeight: '700',
                fontSize: 12,
              }}
            >
              {new Date(day).toLocaleDateString(locale, { weekday: small ? 'narrow' : 'short' })}
            </Text>
          </Target>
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
          <View key={src} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Feather
              name={(['smartphone', 'activity', 'edit-3'] as const)[i]}
              color={c.muted}
              size={17}
            />
            <Text style={{ flex: 1, color: c.ink, fontWeight: '600' }}>
              {['Phone sensor', 'Motion estimate', 'Manual steps'][i]}
            </Text>
            <Text style={{ color: c.ink, fontWeight: '800' }}>{row[src].toLocaleString()}</Text>
          </View>
        ))}
      </View>
      <Body>
        Step history stays on this device. Motion estimates can miss steps or count other movement.
      </Body>
    </Page>
  );
}
