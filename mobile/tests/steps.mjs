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
  const back = changeSource(
    replaceDay(off, { sensor: 0, motion: 8, manual: 4 }),
    'sensor',
  );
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
const walk = Array.from(
  { length: 25 },
  (_, i) => 9.81 + 2.35 * Math.sin((i * 2 * Math.PI) / 25),
);
test('motion rejects a stationary device, isolated bumps and two peaks', () => {
  assert.equal(simulate(still), 0);
  assert.equal(simulate([...still, 14, 14, ...still]), 0);
  assert.equal(simulate([...still, ...walk, ...walk]), 0);
});
test('motion credits confirmed rhythmic peaks and drops a fresh isolated bump', () => {
  assert.equal(
    simulate([...still, ...Array(10).fill(walk).flat(), ...still, ...walk]),
    10,
  );
});
