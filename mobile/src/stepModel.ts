export type Source = 'sensor' | 'motion' | 'off';
export type Day = { sensor: number; motion: number; manual: number };
export type StepLog = {
  version: 2;
  mode: Source;
  day: string;
  days: Record<string, Day>;
  previous?: number;
};

export function localDay(date = new Date(), offset = 0) {
  const d = new Date(date);
  d.setDate(d.getDate() + offset);
  return d.toDateString();
}
export const week = (date = new Date()) =>
  Array.from({ length: 7 }, (_, i) => localDay(date, i - 6));
export const emptyDay = (): Day => ({ sensor: 0, motion: 0, manual: 0 });
export const total = (d: Day) => d.sensor + d.motion + d.manual;
const valid = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;

// Only retain seven local calendar days. Never attribute an overnight sensor
// difference to one day, because a cumulative reading has no step timestamps.
export function restore(raw: string | null, optedIn: boolean, now = new Date()): StepLog {
  const old = raw ? JSON.parse(raw) : null;
  const day = localDay(now);
  const days: Record<string, Day> = {};
  const mode =
    old?.version === 2
      ? old.mode === 'sensor' || old.mode === 'motion'
        ? old.mode
        : 'off'
      : optedIn
        ? 'sensor'
        : 'off';
  for (const key of week(now)) {
    const row = old?.days?.[key];
    if (row && valid(row.sensor) && valid(row.motion) && valid(row.manual)) {
      days[key] = {
        sensor: row.sensor,
        motion: row.motion,
        manual: row.manual,
      };
    } else if (old?.day === key && valid(old.total)) {
      days[key] = { ...emptyDay(), sensor: old.total };
    }
  }
  days[day] ??= emptyDay();
  return {
    version: 2,
    day,
    days,
    mode,
    previous:
      mode === 'sensor' && day === old?.day && valid(old?.previous) ? old.previous : undefined,
  };
}
export function roll(log: StepLog, now = new Date()) {
  if (log.day === localDay(now)) return log;
  return restore(JSON.stringify(log), false, now);
}
export function changeSource(log: StepLog, mode: Source): StepLog {
  return { ...log, mode, previous: undefined };
}
export function replaceDay(log: StepLog, row: Day): StepLog {
  return { ...log, days: { ...log.days, [log.day]: row } };
}
export function reading(log: StepLog, raw: number, now = new Date()): StepLog {
  if (log.mode !== 'sensor' || !valid(raw)) return log;
  const next = roll(log, now);
  if (next.previous === raw) return next;
  const delta = next.previous === undefined || raw < next.previous ? 0 : raw - next.previous;
  const row = next.days[next.day];
  return {
    ...replaceDay(next, { ...row, sensor: row.sensor + delta }),
    previous: raw,
  };
}

// Motion fallback uses only acceleration magnitude. Reject isolated bumps,
// long pauses and implausibly fast repeats. Confirm a rhythm before adding steps.
export function gaitDetector() {
  let gravity = 0,
    lastSample = -Infinity,
    lastPeak = -Infinity,
    interval = 0;
  let armed = true,
    streak = 0,
    signal = 0;
  return (time: number, magnitude: number): number => {
    if (
      !Number.isFinite(time) ||
      !Number.isFinite(magnitude) ||
      magnitude <= 0 ||
      time <= lastSample
    )
      return 0;
    const dt = time - lastSample;
    lastSample = time;
    if (dt > 1100 || magnitude > 32 || magnitude < 2) {
      gravity = 9.81;
      signal = 0;
      armed = true;
      streak = 0;
      lastPeak = -Infinity;
      interval = 0;
      return 0;
    }
    gravity += (magnitude - gravity) * (1 - Math.exp(-dt / 750));
    signal += (magnitude - gravity - signal) * (1 - Math.exp(-dt / 45));
    if (signal < 0.18) armed = true;
    if (!armed || signal < 0.78) return 0;
    armed = false;
    const gap = time - lastPeak;
    if (gap < 275) return 0;
    lastPeak = time;
    if (gap > 1100 || (interval && Math.abs(gap - interval) > 0.44 * interval)) {
      streak = 1;
      interval = 0;
      return 0;
    }
    interval = interval ? 0.65 * interval + 0.35 * gap : gap;
    streak++;
    return streak === 3 ? 3 : streak > 3 ? 1 : 0;
  };
}

// A cumulative step sensor can register successfully yet never advance. Give
// Android time to batch events. Only commit one source for any walking interval.
export function sensorWatch() {
  let first: number | undefined;
  let pending = 0;
  let ignoreUntil = 0;
  return {
    confirmed(now: number) {
      first = undefined;
      pending = 0;
      ignoreUntil = now + 450;
    },
    motion(n: number, now: number) {
      if (now < ignoreUntil || !valid(n)) return 0;
      if (n && first === undefined) first = now;
      pending += n;
      if (first === undefined || now - first < 12000) return 0;
      const credit = pending >= 6 ? pending : 0;
      pending = 0;
      first = undefined;
      return credit;
    },
  };
}

export function addDetected(
  log: StepLog,
  source: 'motion' | 'sensor',
  n: number,
  now = new Date(),
) {
  if (!valid(n) || !n || log.mode !== source) return log;
  const next = roll(log, now);
  const row = next.days[next.day];
  return replaceDay({ ...next, previous: undefined }, { ...row, [source]: row[source] + n });
}
