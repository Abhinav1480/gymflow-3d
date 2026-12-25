import type { Food, Nutrition } from './model';
export async function lookupBarcode(code: string): Promise<Food> {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code))
    throw Error('Use 8, 12, 13 or 14 digits on a food barcode.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const url =
      'https://world.openfoodfacts.org/api/v2/product/' +
      code +
      '.json?fields=product_name,brands,image_front_small_url,ingredients_text,allergens_tags,quantity,serving_size,nutrition_data_per,nutriments';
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
      sugar: 'sugars',
      saturated: 'saturated-fat',
      sodium: 'sodium',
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
        per100[key] = key === 'sodium' ? n * 1000 : n;
    }
    const unit = /ml/i.test(
      [
        data.product.serving_size,
        data.product.nutrition_data_per,
        data.product.quantity,
      ].join(' '),
    )
      ? 'ml'
      : 'g';
    if (!Object.keys(per100).length)
      throw Error(
        'No usable nutrient data. Use its packaging to create a food.',
      );
    return {
      unit,
      id: 'barcode-' + code,
      name: [data.product.brands, data.product.product_name]
        .filter(Boolean)
        .join(' · ')
        .slice(0, 120),
      serving: String(data.product.serving_size ?? '').slice(0, 80),
      imageUrl: /^https:\/\/images\.openfoodfacts\.org\//.test(
        data.product.image_front_small_url,
      )
        ? data.product.image_front_small_url
        : undefined,
      ingredientText: String(data.product.ingredients_text ?? '').slice(
        0,
        2400,
      ),
      allergens: Array.isArray(data.product.allergens_tags)
        ? data.product.allergens_tags.join(', ').slice(0, 600)
        : '',
      scanNote: 'Barcode match · community data, confirm with the package',
      per100,
      source: 'Open Food Facts contributors · ODbL',
      url: 'https://world.openfoodfacts.org/product/' + code,
    };
  } catch (error) {
    if (controller.signal.aborted || error instanceof TypeError)
      throw Error(
        'Product lookup failed. Check your connection, scan the nutrition label or search offline.',
      );
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
