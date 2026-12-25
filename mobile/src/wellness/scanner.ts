import type { Nutrition, Food } from './model';

export const fields = {
  protein: 'Protein',
  carbs: 'Carbohydrate',
  fat: 'Total fat',
  saturated: 'Saturated fat',
  fiber: 'Fiber',
  sugar: 'Sugar',
  sodium: 'Sodium',
};
export type Key = keyof typeof fields;
export const keys = Object.keys(fields) as Key[];
export type Draft = {
  name: string;
  serving: string;
  basis: string;
  ingredients: string;
  allergens: string;
  values: Partial<Record<Key, string>>;
};
const patterns: Record<Key, RegExp> = {
  protein: /\bprotein[s]?\b/i,
  carbs: /\b(?:total )?carb(?:ohydrate)?s?\b/i,
  fat: /^\s*(?:total\s+)?fat\b/i,
  saturated: /\bsaturat(?:ed|es)\b/i,
  sugar: /^\s*(?:total )?sugars?\b/i,
  fiber: /\bfib(?:er|re)\b/i,
  sodium: /\bsodium\b/i,
};
export function readLabel(text: string): Draft {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const serving =
    text.match(/serving size[^\n]*?(\d+(?:\.\d+)?)\s*(?:g\b|grams?)/i)?.[1] ??
    '';
  const per100 = /per\s*100\s*g\b/i.test(text),
    perServing = /per serving|amount per serving/i.test(text);
  const basis = per100 === perServing ? '' : per100 ? '100 g' : 'Serving';
  const values: Draft['values'] = {};
  if (basis)
    for (const key of keys) {
      const line = lines.find((l) => patterns[key].test(l));
      if (!line) continue;
      const match = line.match(/(\d+(?:[.,]\d+)?)\s*(mg|g)\b/i);
      if (
        !match ||
        /[<>]/.test(line) ||
        line.match(/\d\s*(?:mg|g)\b/gi)?.length !== 1
      )
        continue;
      const mg = match[2].toLowerCase() === 'mg';
      const n = Number(match[1].replace(',', '.'));
      values[key] = String(
        key === 'sodium' ? (mg ? n : n * 1000) : mg ? n / 1000 : n,
      );
    }
  return {
    name:
      lines
        .find(
          (l) =>
            !/(nutrition|serving|per 100|ingredients|allergen|contains|\d|protein|fat|sugar|sodium|fibre|carbohydrate)/i.test(
              l,
            ),
        )
        ?.slice(0, 100) ?? '',
    serving,
    basis,
    values,
    ingredients: text.match(/ingredients\s*[:\-]?\s*([^\n]+)/i)?.[1] ?? '',
    allergens:
      text.match(/(?:^|\n)(?:contains|allergens?)\s*[:\-]?\s*([^\n]+)/i)?.[1] ??
      '',
  };
}
export function labelFood(d: Draft, id: string): Food {
  const ref =
    d.basis === '100 g' ? 100 : d.basis === 'Serving' ? Number(d.serving) : 0;
  if (
    (d.serving && !/^\d+(?:\.\d+)?$/.test(d.serving)) ||
    !ref ||
    !Number.isFinite(ref) ||
    ref <= 0 ||
    !d.name.trim()
  )
    throw Error(
      'Confirm the product name, reference column and weight in grams.',
    );
  const per100: Nutrition = {};
  for (const key of keys) {
    const raw = d.values[key]?.trim();
    if (!raw) continue;
    const n = (Number(raw.replace(',', '.')) * 100) / ref;
    if (!Number.isFinite(n) || n < 0 || n > (key === 'sodium' ? 100000 : 100))
      throw Error('Check ' + fields[key] + ' and the serving weight.');
    per100[key] = n;
  }
  if (!Object.keys(per100).length)
    throw Error('Confirm at least one nutrient from the package.');
  return {
    id,
    name: d.name.trim(),
    per100,
    source: 'Package label · user reviewed',
    serving: d.serving ? d.serving + ' g' : undefined,
    ingredientText: d.ingredients,
    allergens: d.allergens,
  };
}
export function suggestions(labels: { name: string; confidence: number }[]) {
  const rules: [RegExp, string[]][] = [
    [/\bapple\b/i, ['171688']],
    [/banana/i, ['173944']],
    [/\bfruit\b/i, ['171688', '173944']],
    [/\beggs?\b/i, ['173424']],
    [/flatbread|chapati|roti/i, ['171844']],
    [/^rice$/i, ['168935']],
    [/lentil|\bdal\b/i, ['172421']],
    [/legume|beans?/i, ['172421', '173757', '175194']],
    [/^chicken$/i, ['171477']],
    [/^milk$/i, ['172217']],
    [/yogurt|curd/i, ['171284']],
    [/idli/i, ['idli']],
    [/dosa/i, ['dosa']],
    [/sambar/i, ['sambar']],
    [/tofu/i, ['172475']],
    [/tomato/i, ['170457']],
    [/almond/i, ['170567']],
    [/salmon/i, ['175168']],
    [/\boats?\b/i, ['173904']],
  ];
  const byId = new Map<
    string,
    { id: string; label: string; confidence: number }
  >();
  for (const l of labels)
    for (const [regex, ids] of rules)
      if (
        regex.test(l.name) &&
        (!/fruit|legume|beans?/i.test(l.name) || l.confidence >= 0.7)
      )
        for (const id of ids)
          if ((byId.get(id)?.confidence ?? -1) < l.confidence)
            byId.set(id, { id, label: l.name, confidence: l.confidence });
  return [...byId.values()].sort((a, b) => b.confidence - a.confidence);
}
