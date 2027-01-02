import { Target, useLayout } from './design';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform, Text, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import Feather from '@expo/vector-icons/Feather';
import { usePalette } from './ui';
import { MotionSteps } from './MotionSteps';
import {
  changeSource,
  reading,
  addDetected,
  sensorWatch,
  restore,
  roll,
  total,
  type Source,
  type StepLog,
} from './stepModel';

type Steps = {
  hasStepSensor?(): boolean;
  startSteps(): boolean;
  startMotion?(): boolean;
  stopSteps(): void;
  addListener(
    name: 'stepReading',
    fn: (event: { raw?: number; delta?: number }) => void,
  ): { remove(): void };
};
const android = Platform.OS === 'android';
const native = android ? requireOptionalNativeModule<Steps>('GymFlowVision') : null;
const permission = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
const needsPermission = android && Number(Platform.Version) >= 29 && !!native?.hasStepSensor;
const journal = 'gymflow.steps.today';
const consent = 'gymflow.steps.enabled';
let writes = Promise.resolve();
function hasSensor() {
  try {
    return !!native?.hasStepSensor?.();
  } catch {
    return false;
  }
}
type Status =
  | 'loading'
  | 'off'
  | 'connecting'
  | 'waiting'
  | 'counting'
  | 'denied'
  | 'unavailable'
  | 'error';
type State = {
  goal: number;
  saveGoal: (goal: number) => Promise<void>;
  log: StepLog;
  status: Status;
  busy: boolean;
  resumeMode: Source | null;
  hardware: boolean;
  warning: string;
  select: (mode: Source) => Promise<void>;
  setManual: (value: number, day: string) => void;
  reload: () => void;
};
const Context = createContext<State | null>(null);
export const useSteps = () => useContext(Context)!;

export function StepCounterProvider({ children }: { children: React.ReactNode }) {
  const [goal, setGoal] = useState(8000);
  useEffect(() => {
    let mounted = true;
    SecureStore.getItemAsync('forge.steps.goal')
      .then((v) => {
        if (mounted && v && /^[1-9]\d{0,5}$/.test(v)) setGoal(+v);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);
  async function saveGoal(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > 999999) throw Error('Invalid step goal');
    await SecureStore.setItemAsync('forge.steps.goal', String(n));
    setGoal(n);
  }
  const [log, setLog] = useState(() => restore(null, false));
  const current = useRef(log);
  const [status, report] = useState<Status>('loading');
  const [hardware, setHardware] = useState(hasSensor);
  const [warning, warn] = useState('');
  const [resumeMode, remember] = useState<Source | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [motion, setMotion] = useState(false);
  const watch = useRef(sensorWatch());
  const [loaded, setLoaded] = useState(false);

  const save = useCallback((next: StepLog) => {
    if (next === current.current) return;
    current.current = next;
    setLog(next);
    writes = writes
      .then(async () => {
        // Coalesce fast batches when the OS key store is busy.
        if (current.current !== next) return;
        await SecureStore.setItemAsync(journal, JSON.stringify(next));
        warn('');
      })
      .catch(() => warn('This change could not be saved on the phone.'));
  }, []);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        await writes;
        const [raw, enabled] = await Promise.all([
          SecureStore.getItemAsync(journal),
          SecureStore.getItemAsync(consent),
        ]);
        if (!live) return;
        const data = restore(raw, enabled === 'yes');
        current.current = data;
        setLog(data);
        setLoaded(true);
        report(data.mode === 'off' ? 'off' : 'connecting');
      } catch {
        if (live) report('error');
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, [attempt]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!loaded || !active) return;
    function rollover() {
      save(roll(current.current));
    }
    rollover();
    const timer = setInterval(rollover, 15000);
    return () => clearInterval(timer);
  }, [active, loaded, save]);

  const mode = log.mode;
  const [startId, restart] = useState(0);
  useEffect(() => {
    setMotion(false);
    if (!loaded || !active || mode === 'off') return;
    watch.current = sensorWatch();
    let alive = true;
    function estimateInstead() {
      if (!alive || current.current.mode !== 'sensor') return;
      save(changeSource(current.current, 'motion'));
      report('connecting');
    }
    let listener: { remove(): void } | undefined;
    async function start() {
      report('connecting');
      try {
        const permitted =
          mode === 'motion' || !needsPermission || (await PermissionsAndroid.check(permission));
        if (!alive) return;
        if (!permitted) {
          save(changeSource(current.current, 'off'));
          report('denied');
          return;
        }
        const available = hasSensor();
        setHardware(available);
        if (mode === 'motion') {
          setMotion(true);
          return;
        }
        if (!available || !native) {
          estimateInstead();
          return;
        }
        listener = native.addListener('stepReading', ({ raw, delta }) => {
          const before = current.current;
          if (!alive || before.mode !== 'sensor') return;
          const next = delta === 1 ? addDetected(before, 'sensor', 1) : reading(before, raw ?? NaN);
          if (next === before) return;
          save(next);
          if (next.days[next.day].sensor > (before.days[next.day]?.sensor ?? 0)) {
            watch.current.confirmed(Date.now());
            report('counting');
          }
        });
        if (!native.startSteps()) return estimateInstead();
        report('waiting');
        // Monitor actual walking during silent hardware periods, never add both feeds.
        if (native.startMotion) setMotion(true);
      } catch {
        if (alive) estimateInstead();
      }
    }
    void start();
    return () => {
      alive = false;
      listener?.remove();
      if (listener) native?.stopSteps?.();
    };
  }, [mode, startId, active, loaded, save]);

  async function select(requested: Source) {
    if (busy || !loaded) return;
    setBusy(true);
    try {
      if (
        requested === 'sensor' &&
        needsPermission &&
        !(await PermissionsAndroid.check(permission))
      ) {
        if ((await PermissionsAndroid.request(permission)) !== PermissionsAndroid.RESULTS.GRANTED) {
          save(changeSource(current.current, 'off'));
          report('denied');
          return;
        }
      }
      const available = hasSensor();
      setHardware(available);
      const choice = requested === 'sensor' && !available ? 'motion' : requested;
      remember(choice === 'off' && mode !== 'off' ? mode : null);
      if (choice !== mode) save(changeSource(roll(current.current), choice));
      else restart((n) => n + 1);
      report(choice === 'off' ? 'off' : 'connecting');
    } catch {
      report('unavailable');
    } finally {
      setBusy(false);
    }
  }
  function setManual(value: number, day: string) {
    const data = roll(current.current);
    if (!loaded || !Number.isSafeInteger(value) || value < 0 || value > 999999 || !data.days[day])
      return;
    save({
      ...data,
      days: { ...data.days, [day]: { ...data.days[day], manual: value } },
    });
  }
  const onBatch = useCallback(
    (n: number) => {
      const data = roll(current.current);
      if (data.day !== current.current.day) {
        watch.current = sensorWatch();
        save(data);
      }
      if (data.mode === 'sensor') {
        const credit = watch.current.motion(n, Date.now());
        if (credit) {
          save(addDetected(changeSource(data, 'motion'), 'motion', credit));
          report('counting');
        }
        return;
      }
      if (data.mode !== 'motion') return;
      report('counting');
      if (n > 0) save(addDetected(data, 'motion', n));
    },
    [save],
  );
  const onFail = useCallback(() => {
    setMotion(false);
    if (current.current.mode === 'motion') report('unavailable');
  }, []);
  return (
    <Context.Provider
      value={{
        goal,
        saveGoal,
        log,
        status,
        busy,
        resumeMode,
        hardware,
        warning,
        select,
        setManual,
        reload: () => {
          report('loading');
          retry((n) => n + 1);
        },
      }}
    >
      {children}
      {motion && active && mode !== 'off' && <MotionSteps onBatch={onBatch} onFail={onFail} />}
    </Context.Provider>
  );
}

export default function StepCounter({ open }: { open: () => void }) {
  const { small } = useLayout();
  const { log, status } = useSteps();
  const c = usePalette(),
    row = log.days[log.day];
  const label =
    status === 'loading'
      ? 'Loading…'
      : status === 'off'
        ? 'Open tracker'
        : status === 'counting'
          ? log.mode === 'motion'
            ? 'Motion estimate'
            : 'Sensor connected'
          : status === 'waiting' || status === 'connecting'
            ? 'Connecting…'
            : 'Check tracking';
  return (
    <Target
      accessibilityRole="button"
      onPress={open}
      style={{
        flex: small ? undefined : 1,
        padding: 15,
        gap: 6,
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 18,
        backgroundColor: c.surface,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Feather name="activity" size={17} color={c.signal} />
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 14, flex: 1 }}>Steps today</Text>
        <Feather name="chevron-right" size={14} color={c.muted} />
      </View>
      <Text style={{ color: c.ink, fontWeight: '800', fontSize: 27 }}>
        {status === 'loading' || status === 'error' ? '—' : total(row).toLocaleString()}
      </Text>
      <Text style={{ color: c.muted, fontSize: 12 }}>{label}</Text>
    </Target>
  );
}
