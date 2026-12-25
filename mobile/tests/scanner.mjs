import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestions, readLabel, labelFood } from '../src/wellness/scanner.ts';
import { lookupBarcode } from '../src/wellness/barcode.ts';
test('English biscuit panel, serving, sodium and unknowns', () => {
  const d = readLabel(
    'Butter Biscuits\nServing size 25 g\nPer serving\nProtein 2 g\nTotal fat 4 g\nSaturated fat 1 g\nSodium 80 mg\nDietary fibre 1 g\nIngredients: wheat\nContains: milk',
  );
  assert.equal(d.allergens, 'milk');
  assert.deepEqual(labelFood(d, 'x').per100, {
    protein: 8,
    fat: 16,
    saturated: 4,
    sodium: 320,
    fiber: 4,
  });
  assert.equal(readLabel('Per 100 g\nSodium 0.3 g').values.sodium, '300');
});
test('ambiguous label needs correction', () => {
  const d = readLabel('Snack\nPer serving Per 100 g\nProtein 2 g 8 g');
  assert.deepEqual(d.values, {});
  assert.throws(() => labelFood(d, 'x'));
  assert.throws(() =>
    labelFood({ ...d, basis: '100 g', values: { fat: '123' } }, 'x'),
  );
});
test('category suggestions across plate regions, no invented brand or recipe', () => {
  const match = (...ls) =>
    suggestions(ls.map((name) => ({ name, confidence: 0.7 }))).map((r) => r.id);
  assert.deepEqual(match('Apple'), ['171688']);
  assert.deepEqual(match('Rice', 'Dal', 'Rice'), ['168935', '172421']);
  assert.deepEqual(match('Food', 'Cheese', 'Unrecognized', 'Bread'), []);
});
test('product lookup, incomplete record, offline and invalid code', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({
      product: {
        product_name: 'Biscuits',
        nutriments: { sodium_100g: 0.1, fat_100g: 16 },
      },
    }),
  }));
  assert.deepEqual((await lookupBarcode('12345678')).per100, {
    fat: 16,
    sodium: 100,
  });
  mock.mock.mockImplementation(async () => {
    throw new TypeError('offline');
  });
  await assert.rejects(lookupBarcode('12345678'), /connection/);
  await assert.rejects(lookupBarcode('12'), /digits/);
});
test('weak fruit regions do not suggest specific fruit on a mixed plate', () => {
  assert.deepEqual(
    suggestions([
      { name: 'Fruit', confidence: 0.57 },
      { name: 'Cuisine', confidence: 0.95 },
    ]),
    [],
  );
});
