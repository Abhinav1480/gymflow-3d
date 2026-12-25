export const nutrientUnits = {
  protein: 'g',
  saturated: 'g', sugar: 'g', sodium: 'mg',
  carbs: 'g',
  fat: 'g',
  fiber: 'g',
  calcium: 'mg',
  iron: 'mg',
  vitaminC: 'mg',
} as const;
export type Nutrient = keyof typeof nutrientUnits;
export const nutrients = Object.keys(nutrientUnits) as Nutrient[];
export type Nutrition = Partial<Record<Nutrient, number>>;
export interface Food {
  id: string;
  name: string;
  per100: Nutrition;
  source: string;
  url?: string;
  ingredients?: Portion[];
  ingredientText?: string;
  allergens?: string;
  imageUrl?: string;
  serving?: string;
  unit?: 'g' | 'ml';
  scanNote?: string;
}
export interface Portion {
  food: Food;
  grams: number;
}
export const meals = [
  'Breakfast',
  'Lunch',
  'Snacks',
  'Dinner',
  'Other',
] as const;
export type Meal = (typeof meals)[number];
export interface Entry extends Portion {
  id: string;
  date: string;
  meal: Meal;
}
export interface CheckIn {
  sleep?: number;
  energy?: string;
  soreness?: string;
  note?: string;
  water?: number;
  activity?: string;
}
export type Category =
  | 'workout'
  | 'rest'
  | 'hydration'
  | 'meal'
  | 'summary'
  | 'timer';
export interface Preferences {
  quietStart: string;
  quietEnd: string;
  enabled: Partial<Record<Category, boolean>>;
  times: Partial<Record<Category, string>>;
}
export interface WellnessState {
  entries: Entry[];
  foods: Food[];
  savedMeals: { id: string; name: string; portions: Portion[] }[];
  recovery: Record<string, CheckIn>;
  reminders: Preferences;
}
export const defaultTimes = {
  workout: '17:00',
  rest: '10:00',
  hydration: '14:00',
  meal: '19:00',
  summary: '18:00',
  timer: '00:00',
};
export const emptyWellness: WellnessState = {
  entries: [],
  foods: [],
  savedMeals: [],
  recovery: {},
  reminders: { quietStart: '21:00', quietEnd: '08:00', enabled: {}, times: {} },
};
export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
export function offsetDay(day: string, delta: number) {
  const date = new Date(day + 'T12:00:00');
  date.setDate(date.getDate() + delta);
  return localDate(date);
}
export function validGrams(value: number) {
  return Number.isFinite(value) && value > 0 && value <= 100000;
}
export function totalNutrients(portions: Portion[]): Nutrition {
  const total: Nutrition = {};
  for (const key of nutrients) {
    if (
      portions.length &&
      portions.every((p) => p.food.per100[key] !== undefined)
    ) {
      total[key] = portions.reduce(
        (sum, p) => sum + (p.grams * (p.food.per100[key] ?? 0)) / 100,
        0,
      );
    }
  }
  return total;
}
export function makeRecipe(
  id: string,
  name: string,
  portions: Portion[],
  yieldGrams: number,
): Food {
  if (
    !validGrams(yieldGrams) ||
    !name.trim() ||
    !portions.length ||
    !portions.every((p) => validGrams(p.grams))
  )
    throw Error(
      'Enter a recipe name, ingredient portions and a positive cooked weight.',
    );
  const per100 = totalNutrients(portions);
  for (const key of nutrients)
    if (per100[key] !== undefined)
      per100[key] = (per100[key]! * 100) / yieldGrams;
  return {
    id,
    name: name.trim(),
    per100,
    source: 'Calculated recipe · ' + yieldGrams + ' g finished weight',
    ingredients: portions,
  };
}
export function getWellnessSummary(
  state: WellnessState,
  day: string | Date = new Date(),
) {
  const date = typeof day === 'string' ? day : localDate(day);
  const entries = state.entries.filter((e) => e.date === date);
  const nutrition = totalNutrients(entries);
  const checkIn = state.recovery[date] || {};
  return {
    entries: entries.length,
    mealCount: new Set(entries.map((e) => e.meal)).size,
    protein: entries.length ? nutrition.protein : 0,
    nutrition,
    water: checkIn.water ?? 0,
    sleep: checkIn.sleep,
    energy: checkIn.energy,
    soreness: checkIn.soreness,
  };
}
export function clockMinutes(time: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    throw Error('Use a 24-hour time such as 08:30.');
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}
export function isQuiet(mins: number, prefs: Preferences) {
  const start = clockMinutes(prefs.quietStart),
    end = clockMinutes(prefs.quietEnd);
  return start > end
    ? mins >= start || mins < end
    : mins >= start && mins < end;
}
export const categoryLabels: Record<Category, string> = {
  workout: 'Planned workout',
  rest: 'Recovery day',
  hydration: 'Water break',
  meal: 'Meal diary',
  summary: 'Weekly review',
  timer: 'Rest timer',
};
export function reminderPlan(prefs: Preferences, workoutDays: number[]) {
  const plan: {
    category: Category;
    days?: number[];
    hour: number;
    minute: number;
  }[] = [];
  clockMinutes(prefs.quietStart);
  clockMinutes(prefs.quietEnd);
  for (const category of Object.keys(categoryLabels) as Category[]) {
    if (category === 'timer' || !prefs.enabled[category]) continue;
    const minutes = clockMinutes(
      prefs.times[category] ?? defaultTimes[category],
    );
    if (isQuiet(minutes, prefs)) continue;
    const weekdays = [0, 1, 2, 3, 4, 5, 6];
    const days =
      category === 'summary'
        ? [0]
        : category === 'workout'
          ? weekdays.filter((d) => workoutDays.includes(d))
          : category === 'rest'
            ? weekdays.filter((d) => !workoutDays.includes(d))
            : undefined;
    plan.push({
      category,
      days,
      hour: Math.floor(minutes / 60),
      minute: minutes % 60,
    });
  }
  return plan;
}

export interface ReminderOccurrence {
  category: Category;
  hour: number;
  minute: number;
  day?: number;
  at?: Date;
}
export function reminderOccurrences(
  preferences: Preferences,
  days: number[],
  exceptions: Record<string, boolean>,
  now: Date,
) {
  const jobs: ReminderOccurrence[] = [];
  const base = reminderPlan(preferences, days);
  const today = localDate(now);
  const affected = new Set(
    Object.keys(exceptions)
      .filter((d) => d >= today)
      .map((d) => new Date(d + 'T12:00:00').getDay()),
  );
  for (const template of base) {
    const { category, hour, minute } = template;
    if (!template.days) {
      jobs.push({ category, hour, minute });
      continue;
    }
    for (const day of template.days) {
      if ((category === 'workout' || category === 'rest') && affected.has(day))
        continue;
      jobs.push({ category, day, hour, minute });
    }
    if (category !== 'workout' && category !== 'rest') continue;
    // Schedule only the weekday(s) with overrides as dated notifications.
    // Seven weeks keeps the total below iOS's limit of 64 pending notifications.
    for (let i = 0; i < 49; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      d.setHours(hour, minute, 0, 0);
      if (d <= now || !affected.has(d.getDay())) continue;
      const workout = exceptions[localDate(d)] ?? days.includes(d.getDay());
      if (workout === (category === 'workout'))
        jobs.push({ category, hour, minute, at: d });
    }
  }
  return jobs;
}
