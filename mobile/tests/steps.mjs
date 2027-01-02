import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  restore,
  reading,
  roll,
  changeSource,
  replaceDay,
  total,
  localDay,
  week,
  gaitDetector,
  sensorWatch,
  addDetected,
} from '../src/stepModel.ts';

const noon = new Date(2026, 2, 7, 12);
const next = new Date(2026, 2, 8, 0, 2);
const day = localDay(noon);
test('migrates the installed counter and anchors the first cumulative sample', () => {
  const log = restore(JSON.stringify({ day, total: 74 }), true, noon);
  assert.equal(log.mode, 'sensor');
  const first = reading(log, 10500, noon);
  assert.equal(total(first.days[day]), 74);
  assert.equal(total(reading(first, 10514, noon).days[day]), 88);
});
test('keeps the raw baseline across restart, ignores repeats, accepts a reset', () => {
  const initial = reading(restore(null, true, noon), 400, noon);
  const resumed = restore(JSON.stringify(initial), false, noon);
  const steps = reading(resumed, 423, noon);
  assert.equal(steps.days[day].sensor, 23);
  for (const value of [423, NaN, -1, Infinity, 2.5])
    assert.equal(reading(steps, value, noon), steps);
  assert.equal(reading(reading(steps, 3, noon), 9, noon).days[day].sensor, 29);
});
test('manual and estimated steps are separate and pausing breaks the baseline', () => {
  const log = reading(restore(null, true, noon), 31, noon);
  const off = changeSource(log, 'off');
  assert.equal(reading(off, 50, noon), off);
  const back = changeSource(replaceDay(off, { sensor: 0, motion: 8, manual: 4 }), 'sensor');
  assert.equal(total(reading(back, 60, noon).days[day]), 12);
  assert.equal(total(reading(reading(back, 60, noon), 72, noon).days[day]), 24);
});
test('local midnight and retention preserve the correct days', () => {
  const log = reading(reading(restore(null, true, noon), 31, noon), 55, noon);
  const morning = reading(log, 100, next);
  assert.equal(morning.days[day].sensor, 24);
  assert.equal(morning.days[localDay(next)].sensor, 0);
  assert.equal(week(next).length, 7);
  assert.equal(roll(morning, new Date(2026, 2, 14)).days[day], undefined);
});
function simulate(magnitudes) {
  const estimate = gaitDetector();
  return magnitudes.reduce((n, v, i) => n + estimate(i * 20, v), 0);
}
const still = Array(60).fill(9.81);
const walk = Array.from({ length: 25 }, (_, i) => 9.81 + 2.35 * Math.sin((i * 2 * Math.PI) / 25));
test('motion rejects a stationary device, isolated bumps and two peaks', () => {
  assert.equal(simulate(still), 0);
  assert.equal(simulate([...still, 14, 14, ...still]), 0);
  assert.equal(simulate([...still, ...walk, ...walk]), 0);
});
test('motion credits confirmed rhythmic peaks and drops a fresh isolated bump', () => {
  assert.equal(simulate([...still, ...Array(10).fill(walk).flat(), ...still, ...walk]), 10);
});

test('quiet hardware switches only on measured walking after batch grace', () => {
  const watch = sensorWatch();
  assert.equal(watch.motion(0, 0), 0);
  assert.equal(watch.motion(3, 3000), 0);
  assert.equal(watch.motion(4, 5100), 0);
  assert.equal(watch.motion(0, 14999), 0);
  assert.equal(watch.motion(0, 15000), 7);
  assert.equal(watch.motion(0, 28000), 0);
});
test('Android data cancels overlapping estimates and late packets', () => {
  const watch = sensorWatch();
  assert.equal(watch.motion(9, 100), 0);
  watch.confirmed(9000);
  assert.equal(watch.motion(3, 9190), 0);
  assert.equal(watch.motion(0, 15000), 0);
  assert.equal(watch.motion(3, 16000), 0);
  assert.equal(watch.motion(0, 28500), 0);
});
test('discrete step sensor, fallback, late readings, manual and pause remain separate', () => {
  const first = reading(restore(null, true, noon), 501, noon);
  const detected = addDetected(first, 'sensor', 1, noon);
  assert.equal(detected.previous, undefined);
  const fallback = addDetected(changeSource(detected, 'motion'), 'motion', 8, noon);
  assert.equal(total(fallback.days[day]), 9);
  assert.equal(reading(fallback, 566, noon), fallback);
  assert.equal(addDetected(fallback, 'sensor', 1, noon), fallback);
  const off = changeSource(fallback, 'off');
  assert.equal(addDetected(off, 'motion', 5, noon), off);
  const tomorrow = addDetected(fallback, 'motion', 4, next);
  assert.equal(total(tomorrow.days[localDay(next)]), 4);
  assert.equal(total(tomorrow.days[day]), 9);
});
test('gentle steady steps register while small stationary noise does not', () => {
  const cycle = (peak) =>
    Array.from({ length: 300 }, (_, i) => 9.81 + peak * Math.sin((i * 2 * Math.PI) / 30));
  assert.equal(simulate(cycle(0.18)), 0);
  assert.equal(simulate(cycle(1.05)), 10);
});
