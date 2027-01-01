import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './exerciseCatalog')
      return next('./exerciseCatalog.ts', context);
    return next(specifier, context);
  },
});
const m = await import('../src/trainingModel.ts');
const monday = new Date(2026, 11, 7, 12);
test('all catalog IDs unique, complete, and referenced presets resolve', () => {
  assert.equal(new Set(m.exercises.map((e) => e.id)).size, m.exercises.length);
  assert.ok(m.exercises.length >= 50);
  for (const e of m.exercises)
    for (const field of [
      'name',
      'muscle',
      'pattern',
      'cue',
      'mistake',
      'breathing',
      'safety',
      'difficulty',
      'unit',
    ])
      assert.ok(e[field], e.id + ' ' + field);
  for (const r of m.presetRoutines)
    for (const p of r.items)
      assert.ok(m.exercises.find((e) => e.id === p.exerciseId));
});
test('beginner weekly suggestions allow recovery including at week boundary', () => {
  const data = m.initialTraining({ days: [0, 1, 2, 3, 4, 5, 6] });
  assert.ok(data.week.filter((r) => r.items.length).length <= 3);
  data.week.forEach((r, i) => {
    if (r.items.length) assert.equal(data.week[(i + 1) % 7].items.length, 0);
  });
  assert.ok(m.initialTraining({ days: [] }).week.every((r) => !r.items.length));
});
test('reported restrictions leave training plan open for customization', () => {
  assert.ok(
    m
      .initialTraining({ limitations: 'recovering from a knee injury' })
      .week.every((r) => !r.items.length),
  );
});
test('date overrides do not mutate weekly plan and survive serialization', () => {
  const data = m.initialTraining();
  data.exceptions[m.dateKey(monday)] = m.restDay();
  assert.equal(
    m.todayPlan(JSON.parse(JSON.stringify(data)), monday).items.length,
    0,
  );
  assert.ok(m.todayPlan(data, m.offsetDate(7, monday)).items.length);
});
test('live edits and logging leave template unchanged; timer freezes and resumes after reload', () => {
  const routine = m.presetRoutines[0],
    s = m.startSession(routine, 10000);
  s.items[0].records.push({ at: 15000, reps: 8, kg: 0 });
  s.restUntil = 75000;
  const paused = m.pauseSession(s, 18000);
  assert.equal(paused.remainingRest, 57000);
  assert.equal(m.elapsed(paused, 60000), 8000);
  const restored = m.resumeSession(JSON.parse(JSON.stringify(paused)), 90000);
  assert.equal(restored.restUntil, 147000);
  assert.equal(m.elapsed(restored, 92000), 10000);
  const final = m.finishSession(restored, 100000);
  assert.equal(final.elapsedMs, 18000);
  assert.equal(final.ended, 100000);
  assert.equal(m.numberOfSets(final), 1);
  assert.equal(routine.items[0].records, undefined);
});
test('replacement selection respects gear and training experience', () => {
  const source = m.exercises.find((e) => e.id === 'cable-curl');
  const result = m.alternatives(source, m.exercises, {
    equipment: ['Dumbbells'],
    experience: 'Beginner',
  });
  assert.ok(result.length);
  assert.ok(
    result.every(
      (e) =>
        e.equipment.every((k) => k === 'Dumbbells') &&
        e.difficulty === 'Beginner' &&
        e.muscle === 'Biceps',
    ),
  );
});
test('assistant handles plan, rest, protein, substitutions, technique, progress and discomfort', () => {
  const data = m.initialTraining();
  const p = { equipment: ['Dumbbells'], experience: 'Beginner' };
  const ask = (q) => m.assistantAnswer(q, data, p, 13.5, monday);
  assert.match(ask("today's plan"), /Bodyweight/);
  assert.match(ask('next rest day'), /Tuesday/);
  assert.match(ask('how much protein'), /14 g/);
  assert.match(ask('replace cable curl'), /Dumbbell curl/i);
  assert.match(ask('How do I do a squat?'), /hips/);
  assert.match(ask('weekly consistency'), /0 session/);
  assert.match(ask('feeling dizzy'), /Pause/);
});

test('pause intervals remain idempotent across reloads and old sessions retain unknown intervals', () => {
  const started = m.startSession(m.presetRoutines[0], 1000);
  const first = m.pauseSession(started, 2000);
  const paused = m.pauseSession(first, 3000);
  const resumed = m.resumeSession(JSON.parse(JSON.stringify(paused)), 4000);
  const second = m.pauseSession(resumed, 7000);
  const finished = m.finishSession(second, 8000);
  assert.deepEqual(finished.pauses, [{started:2000,ended:4000},{started:7000,ended:8000}]);
  assert.equal(finished.elapsedMs,4000);
  assert.deepEqual(m.finishSession(finished,10000),finished);
  const old = {...first};delete old.pausedAt;delete old.pauses;
  assert.equal(m.finishSession(m.resumeSession(old,4000),7000).pauses, undefined);
});

test('active session overrides a scheduled rest day without modifying the template',()=>{
 const d=m.initialTraining({days:[]});
 d.active=m.startSession(m.presetRoutines[0],monday.getTime());
 const today=m.todayState(d,monday);
 assert.equal(today.workout,d.active);
 assert.equal(today.scheduled.items.length,0);
 assert.match(m.assistantAnswer('What is my plan today?',d,{},undefined,monday),/in progress/);
 d.active=null;
 assert.match(m.assistantAnswer('What is my plan today?',d,{},undefined,monday),/rest day/);
});
