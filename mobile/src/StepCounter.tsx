import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import { Body, Button, Card, Label } from './ui';

type Steps = {
  hasStepSensor(): boolean;
  startSteps(): boolean;
  stopSteps(): void;
  addListener(name: 'stepReading', fn: (event: { raw: number }) => void): { remove(): void };
};
const native = Platform.OS === 'android' ? requireOptionalNativeModule<Steps>('GymFlowVision') : null;
const consent = 'gymflow.steps.enabled';
const journal = 'gymflow.steps.today';
let writes = Promise.resolve();

type StepState = { available: boolean; enabled: boolean; loaded: boolean; count: number; message: string; busy: boolean; toggle(): Promise<void> };
const Context = createContext<StepState | null>(null);

export function StepCounterProvider({children}: {children: React.ReactNode}) {
  const [available] = useState(() => !!native?.hasStepSensor?.());
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    SecureStore.getItemAsync(consent).then(value => {
      if (live) { setEnabled(value === 'yes'); setLoaded(true); }
    }).catch(() => { if (live) setMessage('Step settings could not be opened.'); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!available || !enabled || !native) return;
    const sensor = native;
    let live = true, ready = false;
    let day = new Date().toDateString(), total = 0, previous: number | undefined;
    const listener = sensor.addListener('stepReading', ({raw}) => {
      if (!live || !ready || !Number.isFinite(raw)) return;
      const today = new Date().toDateString();
      if (today !== day) { day = today; total = 0; previous = undefined; }
      if (previous !== undefined && raw >= previous) total += Math.floor(raw - previous);
      previous = raw;
      setCount(total);
      const record = JSON.stringify({ day, total });
      writes = writes.then(() => SecureStore.setItemAsync(journal, record)).catch(() => {});
    });
    function refresh() {
      if (!live || !ready) return;
      sensor.stopSteps();
      if (new Date().toDateString() !== day) { day = new Date().toDateString(); total = 0; previous = undefined; setCount(0); }
      if (AppState.currentState === 'active') {
        try { setMessage(sensor.startSteps() ? '' : 'Step readings are unavailable.'); }
        catch { setMessage('Allow physical activity in Android settings to resume.'); }
      }
    }
    const state = AppState.addEventListener('change', refresh);
    writes.then(() => SecureStore.getItemAsync(journal)).then(value => {
      if (!live) return;
      const saved = value ? JSON.parse(value) : null;
      if (saved?.day === day && Number.isSafeInteger(saved.total) && saved.total >= 0) total = saved.total;
      setCount(total); ready = true; refresh();
    }).catch(() => { if (live) setMessage('Saved steps could not be opened.'); });
    return () => { live = false; state.remove(); listener.remove(); sensor.stopSteps(); };
  }, [enabled, available]);
  async function toggle() {
    setBusy(true);
    try {
      if (!enabled && Number(Platform.Version) >= 29 &&
        await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION) !== PermissionsAndroid.RESULTS.GRANTED) {
        setMessage('Physical activity permission is needed to count steps.'); return;
      }
      await SecureStore.setItemAsync(consent, enabled ? 'no' : 'yes');
      setMessage(''); setEnabled(!enabled);
    } catch { setMessage('Step tracking could not be changed.'); }
    finally { setBusy(false); }
  }
  return <Context.Provider value={{ available, enabled, loaded, count, message, busy, toggle }}>{children}</Context.Provider>;
}

export default function StepCounter() {
  const state = useContext(Context);
  if (!state) return null;
  const { available, enabled, loaded, count, message, busy, toggle } = state;
  return <Card><Label>Step counter</Label>
    <Body>{!available ? 'Step sensor unavailable on this device.' : enabled ? count.toLocaleString() + ' steps recorded today' : 'Step tracking is off.'}</Body>
    {available && <><Body>Tracks steps across app screens. On return, adds any steps your phone recorded while the app was in the background. Your total stays on this device.</Body>
      <Button secondary title={enabled ? 'Turn off step tracking' : 'Enable step tracking'} disabled={!loaded || busy} onPress={() => void toggle()} /></>}
    {!!message && <Body>{message}</Body>}
  </Card>;
}
