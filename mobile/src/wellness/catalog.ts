import { ingredients } from './foods';
import { makeRecipe } from './model';
import type { Food, Nutrition } from './model';

function recipe(
  id: string,
  name: string,
  grams: number,
  parts: [string, number][],
) {
  return makeRecipe(
    id,
    name,
    parts.map(([key, weight]) => ({
      food: ingredients.find((f) => f.id === key)!,
      grams: weight,
    })),
    grams,
  );
}
export const catalog = [
  ...ingredients,
  recipe('idli', 'Idli, steamed rice and urad batter', 450, [
    ['169756', 120],
    ['174259', 40],
  ]),
  recipe('dosa', 'Dosa, rice and urad with oil', 390, [
    ['169756', 120],
    ['174259', 40],
    ['172336', 10],
  ]),
  recipe('sambar', 'Sambar, tomato and toor dal', 550, [
    ['172437', 180],
    ['170457', 100],
    ['172336', 5],
  ]),
];
export async function lookupBarcode(code: string): Promise<Food> {
  if (!/^\d{8,14}$/.test(code))
    throw Error('Use the 8–14 digits on a food barcode.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const url =
      'https://world.openfoodfacts.org/api/v2/product/' +
      code +
      '.json?fields=product_name,nutriments';
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'GymFlow3D/1.0 (mobile fitness diary)' },
    });
    if (res.status === 404)
      throw Error('Product missing. Add its label using Custom food.');
    if (!res.ok)
      throw Error(
        'Product lookup is unavailable. You can still log a custom food.',
      );
    const data = await res.json();
    const record = data.product?.nutriments;
    if (!record || !data.product.product_name)
      throw Error('No nutrition label found. Add a custom food.');
    const per100: Nutrition = {};
    for (const [key, field] of Object.entries({
      protein: 'proteins',
      carbs: 'carbohydrates',
      fat: 'fat',
      fiber: 'fiber',
    }) as [keyof Nutrition, string][]) {
      const raw = record[field + '_100g'];
      const n = Number(raw);
      if (
        raw !== null &&
        raw !== undefined &&
        raw !== '' &&
        Number.isFinite(n) &&
        n >= 0 &&
        n <= 100
      )
        per100[key] = n;
    }
    if (per100.protein === undefined)
      throw Error(
        'The product lacks a protein value. Use its packaging to create a food.',
      );
    return {
      id: 'barcode-' + code,
      name: String(data.product.product_name).slice(0, 120),
      per100,
      source: 'Open Food Facts contributors · ODbL',
      url: 'https://world.openfoodfacts.org/product/' + code,
    };
  } finally {
    clearTimeout(timeout);
  }
}
