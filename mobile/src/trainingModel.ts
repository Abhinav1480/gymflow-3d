import { exercises, type Exercise } from './exerciseCatalog';
export { exercises };
export type { Exercise };
export type TrainingProfile = {
  equipment?: string[];
  experience?: string;
  levelSince?: number;
  days?: number[];
  limitations?: string;
  duration?: number;
  ageRange?: string;
  location?: string;
  goals?: string[];
  activities?: string[];
};
export type Prescription = { exerciseId: string; sets: number; reps: number };
export type Routine = { name: string; items: Prescription[] };
export type SetRecord = { reps: number; kg: number; at: number };
export type SessionItem = Prescription & {
  records: SetRecord[];
  skipped: boolean;
};
export type Session = {
  id: string;
  name: string;
  started: number;
  ended: number | null;
  elapsedMs: number;
  pauses?: { started: number; ended: number }[];
  pausedAt?: number | null;
  runningSince: number | null;
  restUntil: number | null;
  remainingRest: number;
  current: number;
  items: SessionItem[];
  note: string;
};
export type TrainingData = {
  week: Routine[];
  exceptions: Record<string, Routine>;
  templates: Routine[];
  custom: Exercise[];
  favorites: string[];
  active: Session | null;
  history: Session[];
};
export const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
export function offsetDate(delta: number, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + delta);
  return d;
}
export function todayPlan(data: TrainingData, date = new Date()): Routine {
  return data.exceptions[dateKey(date)] ?? data.week[date.getDay()];
}
/** An unfinished workout is always resumable, even on a planned rest day. */
export function todayState(data: TrainingData, now=new Date()){
 const scheduled=todayPlan(data,now);
 const completed=data.history.filter(s=>s.ended && dateKey(new Date(s.ended))===dateKey(now));
 return {scheduled, workout:data.active??scheduled, active:data.active, completed};
}
export const restDay = (): Routine => ({ name: 'Rest & recovery', items: [] });
export function prescription(id: string): Prescription {
  return {
    exerciseId: id,
    sets: 2,
    reps: exercises.find((e) => e.id === id)?.unit === 'sec' ? 20 : 8,
  };
}
const designs: Record<string, string[]> = {
  'Bodyweight basics': ['wall-push-up', 'squat', 'bird-dog'],
  'Full body': [
    'squat',
    'dumbbell-chest-press',
    'single-arm-dumbbell-row',
    'dead-bug',
  ],
  'Upper body': ['machine-chest-press', 'machine-row', 'dumbbell-curl'],
  'Lower body': ['leg-press', 'glute-bridge', 'calf-raise'],
  Push: ['push-up', 'shoulder-press', 'rope-pushdown'],
  Pull: ['lat-pulldown', 'seated-cable-row', 'hammer-curl'],
  Legs: ['squat', 'step-up', 'leg-curl'],
  'Easy mobility': ['shoulder-circles', 'cat-cow', 'seated-hamstring-stretch'],
  'Walking session': ['march-in-place', 'easy-walk', 'calf-stretch'],
  'Dumbbell foundations': ['squat', 'dumbbell-curl', 'wall-push-up', 'bird-dog'],
};
export const presetRoutines = Object.entries(designs).map(([name, ids]) => ({
  name,
  items: ids.map(prescription),
}));
export function initialTraining(profile: TrainingProfile = {}): TrainingData {
  const selected = profile.days ?? [1, 3, 5];
  const slots: number[] = [];
  for (const day of [...new Set(selected)].sort((a, b) => a - b)) {
    if (
      day >= 0 &&
      day < 7 &&
      slots.length < 3 &&
      !slots.some((d) => Math.abs(d - day) === 1 || Math.abs(d - day) === 6)
    )
      slots.push(day);
  }
  const gentle = Boolean(
    profile.limitations?.trim() &&
      !/^(none|no|n\/a)$/i.test(profile.limitations.trim()),
  );
  const interests = [...(profile.goals ?? []), ...(profile.activities ?? [])];
  let name = 'Bodyweight basics';
  if (interests.some((g) => /mobility|flexib/i.test(g))) name = 'Easy mobility';
  else if (interests.some((g) => /walk|endurance/i.test(g))) name = 'Walking session';
  else if (profile.equipment?.includes('Dumbbells')) {
    name = profile.equipment.includes('Bench') && profile.experience !== 'Beginner'
      ? 'Full body' : 'Dumbbell foundations';
  }
  const base = gentle ? restDay() : presetRoutines.find(r => r.name === name)!;
  const length = profile.duration ?? 30;
  const level = profile.experience === 'Experienced' ? 'Advanced' : profile.experience ?? 'Beginner';
  const has = (item: string) => profile.equipment?.includes(item);
  const push = level === 'Beginner' ? 'wall-push-up' : 'push-up';
  const pull = has('Dumbbells') ? 'dumbbell-curl' : has('Resistance band') ? 'band-curl' : 'bird-dog';
  const plans = [
    ['squat', push, pull, 'glute-bridge', 'dead-bug'],
    ['glute-bridge', has('Dumbbells') ? 'hammer-curl' : push, 'dead-bug', 'calf-raise', 'bird-dog'],
    ['calf-raise', 'squat', 'bird-dog', push, 'glute-bridge'],
  ];
  if (has('Dumbbells') && has('Bench') && level !== 'Beginner') {
    plans[0][1] = 'dumbbell-chest-press';
    plans[0][2] = 'single-arm-dumbbell-row';
    plans[2][2] = 'single-arm-dumbbell-row';
  }
  const count = length < 20 ? 2 : length < 35 ? 3 : level === 'Advanced' ? 5 : 4;
  const strength = !gentle && !['Walking session','Easy mobility'].includes(name);
  const week = weekdays.map((_, i) =>
    slots.includes(i)
      ? {
          name: strength ? base.name + ' · ' + ['A','B','C'][slots.indexOf(i)] : base.name,
          items: strength ? plans[slots.indexOf(i)].slice(0,count).map(id => ({
            ...prescription(id), sets: level === 'Advanced' && length >= 35 ? 3 : 2,
            reps: level === 'Beginner' ? 8 : 10,
          })) : base.items
            .slice(0, length < 20 ? 2 : length < 35 ? 3 : 4)
            .map((p) => ({ ...p })),
        }
      : restDay(),
  );
  return {
    week,
    exceptions: {},
    templates: [],
    custom: [],
    favorites: [],
    active: null,
    history: [],
  };
}
export function sessionItem(p: Prescription): SessionItem {
  return { ...p, records: [], skipped: false };
}
export function startSession(r: Routine, now = Date.now()): Session {
  if (!r.items.length) throw new Error('Choose at least one exercise');
  return {
    id: String(now) + '-' + Math.random().toString(36).slice(2, 8),
    name: r.name,
    started: now,
    ended: null,
    elapsedMs: 0,
    pauses: [],
    pausedAt: null,
    runningSince: now,
    restUntil: null,
    remainingRest: 0,
    current: 0,
    items: r.items.map(sessionItem),
    note: '',
  };
}
export function elapsed(s: Session, now = Date.now()) {
  return (
    s.elapsedMs +
    (s.runningSince === null ? 0 : Math.max(0, now - s.runningSince))
  );
}
export function pauseSession(s: Session, now = Date.now()): Session {
  if (s.ended !== null || s.runningSince === null) return s;
  return {
    ...s,
    pausedAt: now,
    elapsedMs: elapsed(s, now),
    runningSince: null,
    remainingRest:
      s.restUntil === null ? s.remainingRest : Math.max(0, s.restUntil - now),
    restUntil: null,
  };
}
function completedPauses(s: Session, now: number) {
  if (!s.pauses || s.pausedAt == null || now <= s.pausedAt) return s.pauses;
  return [...s.pauses, { started: s.pausedAt, ended: now }];
}
export function resumeSession(s: Session, now = Date.now()): Session {
  return s.ended !== null || s.runningSince !== null
    ? s
    : {
        ...s,
        pauses: completedPauses(s, now),
        pausedAt: null,
        runningSince: now,
        restUntil: s.remainingRest > 0 ? now + s.remainingRest : null,
        remainingRest: 0,
      };
}
export function finishSession(s: Session, now = Date.now()): Session {
  if (s.ended !== null) return s;
  return {
    ...s, elapsedMs: elapsed(s, now), runningSince: null, restUntil: null,
    remainingRest: 0, pausedAt: null, pauses: completedPauses(s, now), ended: now,
  };
}
export function numberOfSets(s: Session) {
  return s.items.reduce((n, i) => n + i.records.length, 0);
}
export function alternatives(
  e: Exercise,
  all: Exercise[],
  profile: TrainingProfile = {},
): Exercise[] {
  if (profile.limitations?.trim() && !/^(none|no|n\/a)$/i.test(profile.limitations.trim())) return [];
  const available = (profile.equipment ?? []).map((s) => s.toLowerCase());
  const free = ['wall', 'chair'];
  const levels = ['Beginner', 'Intermediate', 'Advanced'];
  const level = levels.findIndex((l) =>
    profile.experience?.toLowerCase().includes(l.toLowerCase()),
  );
  return all
    .filter(
      (a) =>
        a.id !== e.id &&
        a.muscle === e.muscle &&
        (level < 0 || levels.indexOf(a.difficulty) <= level) &&
        (!profile.equipment ||
          a.equipment.every(
            (k) =>
              free.includes(k.toLowerCase()) ||
              available.includes(k.toLowerCase()),
          )),
    )
    .sort(
      (a, b) =>
        Number(b.pattern === e.pattern) - Number(a.pattern === e.pattern) ||
        a.equipment.length - b.equipment.length,
    );
}
export function assistantAnswer(
  q: string,
  data: TrainingData,
  p: TrainingProfile = {},
  protein?: number,
  now = new Date(),
): string {
  const prompt = q.toLowerCase(),
    all = [...exercises, ...data.custom];
  if (/pain|dizz|injur|faint/.test(prompt))
    return 'Pause your session. Tell a trusted adult or coach how you feel and ask a healthcare professional about symptoms before returning to exercise.';
  const named = all.filter(e => prompt.includes(e.name.toLowerCase())).sort((a,b)=>b.name.length-a.name.length)[0];
  if (/protein|meal|food/.test(prompt))
    return protein === undefined
      ? 'Open Nutrition and select a food and serving size to see its estimated protein.'
      : `Your diary has about ${Math.round(protein)} g of protein logged today. Serving sizes and recipes change the estimate.`;
  if (/rest|recover/.test(prompt)) {
    for (let i = 0; i < 8; i++) {
      const d = offsetDate(i, now);
      if (!todayPlan(data, d).items.length)
        return i === 0
          ? 'Today is a planned recovery day.'
          : `Your next planned rest day is ${d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}.`;
    }
    return 'There is no rest day scheduled this week. You can add one in the planner.';
  }
  if (/consisten|histor|often|progress/.test(prompt)) {
    const since = offsetDate(-6, now);
    since.setHours(0, 0, 0, 0);
    const entries = data.history.filter(
      (s) => s.ended !== null && s.ended >= +since && numberOfSets(s) > 0,
    );
    return `You logged ${entries.length} session(s) across ${new Set(entries.map((s) => dateKey(new Date(s.started)))).size} active day(s) in the past week. Recovery days are part of a balanced routine.`;
  }
  if (named) {
    if (/replac|alternat|instead/.test(prompt)) {
      const names = alternatives(named, all, p)
        .slice(0, 3)
        .map((e) => e.name);
      return names.length
        ? 'For the same muscle group, explore ' +
            names.join(', ') +
            '. Check that the movement suits your limitations.'
        : 'No matching alternative with your current filters. Adjust your plan or ask a coach.';
    }
    if (/muscle|work(s)?\b|involve/.test(prompt))
      return (
        named.name +
        ' works ' +
        [named.muscle, ...named.secondary].join(', ') +
        '.'
      );
    return named.cue + ' ' + named.breathing;
  }
  const mentioned = all.filter((e) =>
    [e.muscle, ...e.equipment].some((k) =>
      prompt.includes(k.toLowerCase().replace(/s$/, '')),
    ),
  );
  if (mentioned.length)
    return (
      'From your library: ' +
      mentioned
        .slice(0, 6)
        .map((e) => e.name)
        .join(', ') +
      '.'
    );
  if (/plan|today|workout|schedule/.test(prompt)) {
    const {workout:r,active}=todayState(data,now);
    if(active) return active.name+' is in progress. Resume your session when ready.';
    return r.items.length
      ? r.name +
          ' today: ' +
          r.items
            .map(
              (i) =>
                all.find((e) => e.id === i.exerciseId)?.name ?? i.exerciseId,
            )
            .join(', ') +
          '.'
      : 'Today is a rest day. Your planner can show upcoming sessions.';
  }
  return 'I can check your schedule, recent activity, food diary, or exercise library. Try “How do I do a squat?” or “When is my next rest day?”';
}
