import type { Journal } from './storage';
import { exercises } from './exerciseCatalog';
import type { Routine, Session, Exercise } from './trainingModel';
import type { Food, Portion } from './wellness/model';

const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
const list = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');
const finite = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0;
const positive = (v: unknown) => finite(v) && Number.isInteger(v) && v > 0;
const clock = (v: unknown) => v === null || finite(v);
const day = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const meal = (v: unknown) =>
  ['Breakfast', 'Lunch', 'Snacks', 'Dinner', 'Other'].includes(String(v));
function food(v: Food) {
  return (
    object(v) &&
    typeof v.name === 'string' &&
    typeof v.id === 'string' &&
    object(v.per100) &&
    Object.values(v.per100).every(finite)
  );
}
function portion(v: Portion) {
  return object(v) && food(v.food) && finite(v.grams) && v.grams > 0;
}
function exercise(v: Exercise) {
  return (
    object(v) &&
    [
      'id',
      'name',
      'muscle',
      'difficulty',
      'pattern',
      'cue',
      'mistake',
      'breathing',
      'safety',
      'unit',
    ].every((k) => typeof v[k as keyof Exercise] === 'string') &&
    list(v.secondary) &&
    list(v.equipment)
  );
}
export function parseJournal(value: unknown): Journal {
  const s = value as Journal;
  const invalid = () => {
    throw new Error(
      'This journal has an unsupported or damaged format. Your local copy has been preserved.',
    );
  };
  if (
    !object(s) ||
    s.version !== 1 ||
    !object(s.profile) ||
    typeof s.profile.name !== 'string' ||
    !Array.isArray(s.profile.days) ||
    !s.profile.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) ||
    !['equipment', 'goals', 'activities'].every((k) =>
      list(s.profile[k as keyof Journal['profile']]),
    ) ||
    !finite(s.profile.duration) ||
    !['ageRange', 'experience', 'location', 'limitations', 'diet'].every(
      (k) => typeof s.profile[k as keyof Journal['profile']] === 'string',
    )
  )
    return invalid();
  if (
    !['English', 'हिन्दी', 'తెలుగు'].includes(s.language) ||
    typeof s.light !== 'boolean' ||
    typeof s.playlist !== 'string'
  )
    return invalid();
  const t = s.training;
  if (
    !object(t) ||
    !Array.isArray(t.custom) ||
    !t.custom.every(exercise) ||
    !list(t.favorites)
  )
    return invalid();
  const known = new Set([...exercises, ...t.custom].map((e) => e.id));
  const routine = (r: Routine) =>
    object(r) &&
    typeof r.name === 'string' &&
    Array.isArray(r.items) &&
    r.items.every(
      (i) =>
        object(i) &&
        known.has(i.exerciseId) &&
        positive(i.reps) &&
        positive(i.sets),
    );
  const session = (v: Session) =>
    routine(v) &&
    typeof v.id === 'string' &&
    finite(v.started) &&
    clock(v.ended) &&
    finite(v.elapsedMs) &&
    clock(v.runningSince) &&
    clock(v.restUntil) &&
    finite(v.remainingRest) &&
    Number.isInteger(v.current) &&
    v.current >= 0 &&
    v.current <= v.items.length &&
    typeof v.note === 'string' &&
    v.items.every(
      (i) =>
        Array.isArray(i.records) &&
        i.records.every(
          (r) => object(r) && finite(r.at) && positive(r.reps) && finite(r.kg),
        ),
    );
  if (
    !Array.isArray(t.week) ||
    t.week.length !== 7 ||
    !t.week.every(routine) ||
    !object(t.exceptions) ||
    !Object.entries(t.exceptions).every(([k, r]) => day(k) && routine(r)) ||
    !Array.isArray(t.templates) ||
    !t.templates.every(routine) ||
    !Array.isArray(t.history) ||
    !t.history.every(session) ||
    (t.active !== null && !session(t.active))
  )
    return invalid();
  const w = s.wellness;
  if (
    !object(w) ||
    !Array.isArray(w.entries) ||
    !w.entries.every((e) => portion(e) && meal(e.meal) && day(e.date)) ||
    !Array.isArray(w.foods) ||
    !w.foods.every(food) ||
    !Array.isArray(w.savedMeals) ||
    !w.savedMeals.every(
      (m) =>
        object(m) &&
        typeof m.name === 'string' &&
        Array.isArray(m.portions) &&
        m.portions.every(portion),
    ) ||
    !object(w.recovery) ||
    !Object.entries(w.recovery).every(([k, v]) => day(k) && object(v)) ||
    !object(w.reminders) ||
    !object(w.reminders.enabled) ||
    !object(w.reminders.times) ||
    typeof w.reminders.quietStart !== 'string' ||
    typeof w.reminders.quietEnd !== 'string'
  )
    return invalid();
  return s;
}
