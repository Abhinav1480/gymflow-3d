const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  totalNutrients,
  makeRecipe,
  validGrams,
  localDate,
  offsetDay,
  emptyWellness,
  getWellnessSummary,
  reminderPlan,
  isQuiet,
} = require('../src/wellness/model.ts');
const { advancePose } = require('../src/wellness/pose.ts');
const { ingredients } = require('../src/wellness/foods.ts');
const egg = ingredients.find((f) => f.id === '173424');
const curd = ingredients.find((f) => f.id === '171284');

test('Two portions are scaled from USDA values without intermediate rounding', () => {
  assert.equal(egg.per100.protein, 12.58);
  assert.equal(totalNutrients([{ food: egg, grams: 50 }]).protein, 6.29);
  const portions = [
    { food: egg, grams: 50 },
    { food: curd, grams: 200 },
  ];
  const total = totalNutrients(portions);
  assert.equal(total.protein, 6.29 + curd.per100.protein * 2);
  const recipe = makeRecipe('mix', 'Mix', portions, 220);
  assert.ok(
    Math.abs(
      totalNutrients([{ food: recipe, grams: 110 }]).protein -
        total.protein / 2,
    ) < 1e-10,
  );
});
test('Unknown vitamins and fiber are not treated as zeros', () => {
  const labelled = { ...egg, per100: { protein: 2 } };
  assert.equal(
    totalNutrients([
      { food: egg, grams: 10 },
      { food: labelled, grams: 10 },
    ]).fiber,
    undefined,
  );
  assert.deepEqual(totalNutrients([]), {});
});
test('Finished recipe weight and ingredient weights must be finite and positive', () => {
  for (const number of [0, -1, Infinity, NaN, 100001]) {
    assert.equal(validGrams(number), false);
    assert.throws(() =>
      makeRecipe('r', 'Mix', [{ food: egg, grams: 3 }], number),
    );
    assert.throws(() =>
      makeRecipe('r', 'Mix', [{ food: egg, grams: number }], 100),
    );
  }
});
test('Summaries filter by local date and count distinct meal occasions', () => {
  const date = localDate(new Date(2025, 11, 31, 23, 59));
  assert.equal(date, '2025-12-31');
  assert.equal(offsetDay(date, 1), '2026-01-01');
  const first = { id: 'a', date, meal: 'Lunch', food: egg, grams: 50 };
  const s = getWellnessSummary(
    {
      ...emptyWellness,
      entries: [
        first,
        { ...first, id: 'b' },
        { ...first, id: 'c', date: '2026-01-01' },
      ],
      recovery: { [date]: { water: 400, sleep: 8 } },
    },
    date,
  );
  assert.equal(s.entries, 2);
  assert.equal(s.mealCount, 1);
  assert.equal(s.protein, 12.58);
  assert.equal(s.water, 400);
  assert.equal(s.sleep, 8);
});
test('Quiet window crosses midnight and weekly reminders follow actual plan', () => {
  const prefs = {
    quietStart: '22:00',
    quietEnd: '08:00',
    enabled: {
      meal: true,
      workout: true,
      rest: true,
      timer: true,
      summary: true,
    },
    times: { meal: '23:00' },
  };
  assert.ok(isQuiet(7 * 60 + 59, prefs));
  assert.equal(isQuiet(480, prefs), false);
  assert.ok(isQuiet(22 * 60, prefs));
  assert.equal(
    isQuiet(13 * 60, { ...prefs, quietStart: '12:00', quietEnd: '12:00' }),
    false,
  );
  const scheduled = reminderPlan(prefs, [1, 4, 1]);
  assert.deepEqual(
    scheduled.map((s) => [s.category, s.days]),
    [
      ['workout', [1, 4]],
      ['rest', [0, 2, 3, 5, 6]],
      ['summary', [0]],
    ],
  );
  assert.throws(() => reminderPlan({ ...prefs, quietStart: '48:75' }, []));
});
const pose = (flexed = false, confidence = 1) => [
  { name: 'leftShoulder', x: 0.5, y: 0.1, confidence },
  { name: 'leftElbow', x: 0.5, y: 0.4, confidence },
  {
    name: 'leftWrist',
    x: flexed ? 0.65 : 0.5,
    y: flexed ? 0.2 : 0.8,
    confidence,
  },
];
const start = { phase: 'unknown', reps: 0, confidence: 0, feedback: '' };
test('A full observed cycle is needed before a rep is counted', () => {
  const step = (arr) =>
    arr.reduce((s, p) => advancePose(p, 'Curl', 0.75, s), start);
  assert.equal(step([pose(true), pose(false)]).reps, 0);
  assert.equal(step([pose(), pose(true), pose(true), pose()]).reps, 1);
  assert.equal(step([pose(), pose(true), pose(true, 0.3), pose()]).reps, 0);
});

test('Rescheduled dates override recurring workouts and leave hydration recurring', () => {
  const { reminderOccurrences } = require('../src/wellness/model.ts');
  const prefs = {
    ...emptyWellness.reminders,
    enabled: { workout: true, rest: true, hydration: true },
  };
  const now = new Date(2026, 0, 5, 8);
  const override = { '2026-01-05': false, '2026-01-06': true };
  const jobs = reminderOccurrences(prefs, [1, 3], override, now);
  const dates = jobs
    .filter((j) => j.at)
    .map((j) => [localDate(j.at), j.category]);
  assert.deepEqual(
    dates.find(([day]) => day === '2026-01-05'),
    ['2026-01-05', 'rest'],
  );
  assert.deepEqual(
    dates.find(([day]) => day === '2026-01-06'),
    ['2026-01-06', 'workout'],
  );
  assert.equal(
    jobs.filter((j) => j.category === 'workout' && j.day === 1).length,
    0,
  );
  assert.ok(jobs.some((j) => j.category === 'workout' && j.day === 3));
  assert.equal(jobs.filter((j) => j.category === 'hydration').length, 1);
  assert.ok(jobs.length < 64);
});
