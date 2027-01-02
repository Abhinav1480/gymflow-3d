import { Count, Empty } from '../Shared';
import { Target, IconKey } from '../design';
import { useTrainingPalette } from '../trainingUi';
import { useTranslate, useLocale } from '../language';
import React, { useState } from 'react';
import { Alert, Image, Linking, View } from 'react-native';
import { FoodScanner } from './FoodScanner';
import { randomUUID } from 'expo-crypto';
import { Button, Card, Field, Page, Row, T } from '../trainingUi';
import { catalog } from './catalog';

import {
  localDate,
  makeRecipe,
  meals,
  nutrientUnits,
  nutrients,
  offsetDay,
  totalNutrients,
  validGrams,
} from './model';
import type { Entry, Food, Meal, Nutrition, Portion, WellnessState } from './model';
const format = (v: number) => String(Math.round(v * 10) / 10);
const nutrientLabel = {
  protein: 'Protein',
  carbs: 'Carbohydrate',
  fat: 'Fat',
  sugar: 'Sugar',
  saturated: 'Saturated fat',
  sodium: 'Sodium',
  fiber: 'Fiber',
  iron: 'Iron',
  calcium: 'Calcium',
  vitaminC: 'Vitamin C',
};
type Mode = 'diary' | 'search' | 'custom' | 'recipe' | 'barcode' | 'photo' | 'portion' | 'meal';
type Props = {
  value: WellnessState;
  onChange: (v: WellnessState) => void;
  startPhoto?: boolean;
};
export function DateNav({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  const locale = useLocale(),
    palette = useTrainingPalette();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        justifyContent: 'space-between',
      }}
    >
      <IconKey
        c={palette}
        name="chevron-left"
        label="Previous day"
        onPress={() => setDay(offsetDay(day, -1))}
      />
      <T style={{ fontWeight: '700', textAlign: 'center' }}>
        {new Date(day + 'T12:00:00').toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}
      </T>
      <IconKey
        c={palette}
        name="chevron-right"
        label="Next day"
        disabled={day >= localDate()}
        onPress={() => setDay(offsetDay(day, 1))}
      />
    </View>
  );
}
export function NutritionDiary({ value, onChange, startPhoto = false }: Props) {
  const tr = useTranslate();
  const [date, setDate] = useState(localDate),
    [mode, setMode] = useState<Mode>(startPhoto ? 'photo' : 'diary'),
    [meal, setMeal] = useState<Meal>('Breakfast');
  const [selected, setSelected] = useState<Food>(),
    [grams, setGrams] = useState('100'),
    [entryId, setEntryId] = useState('');
  const [query, setQuery] = useState(''),
    [name, setName] = useState(''),
    [data, setData] = useState<Partial<Record<keyof Nutrition, string>>>({});
  const [parts, setParts] = useState<Portion[]>([]),
    [recipeFood, setRecipeFood] = useState<Food>(catalog[0]),
    [yieldWeight, setYieldWeight] = useState('');
  const [error, setError] = useState(''),
    [queue, setQueue] = useState<Food[]>([]);
  const all = [...value.foods, ...catalog],
    entries = value.entries.filter((e) => e.date === date),
    nutrition = totalNutrients(entries);
  const recent = Array.from(
    new Map([...value.entries].reverse().map((e) => [e.food.id, e.food])).values(),
  ).slice(0, 6);
  const search = all.filter(
    (f) =>
      f.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      tr(f.name).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const shown = search.slice(0, 60);
  const change = (m: Mode) => {
    if (m !== 'portion') setQueue([]);
    setMode(m);
    setError('');
  };
  const choose = (food: Food, entry?: Entry) => {
    setSelected(food);
    setEntryId(entry?.id ?? '');
    setGrams(String(entry?.grams ?? 100));
    if (entry) setMeal(entry.meal);
    change('portion');
  };
  const confirmPhotoMatch = (food: Food) => {
    choose(food);
    setGrams('');
  };
  const number = Number(grams),
    valid = validGrams(number);
  function log() {
    if (!selected || !valid) return;
    const entry: Entry = {
      id: entryId || randomUUID(),
      food: selected,
      grams: number,
      date,
      meal,
    };
    const foods =
      /^(barcode|label)-/.test(selected.id) && !all.some((f) => f.id === selected.id)
        ? [...value.foods, selected]
        : value.foods;
    onChange({
      ...value,
      foods,
      entries: entryId
        ? value.entries.map((e) => (e.id === entryId ? entry : e))
        : [...value.entries, entry],
    });
    if (queue.length) {
      confirmPhotoMatch(queue[0]);
      setQueue(queue.slice(1));
      return;
    }
    change('diary');
  }
  function makeCustom() {
    if (!name.trim() || !data.protein?.trim()) {
      setError('Enter a name and the protein value from the food label.');
      return;
    }
    const per100: Nutrition = {};
    for (const key of nutrients) {
      const raw = data[key]?.trim();
      if (!raw) continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || (nutrientUnits[key] === 'g' && n > 100)) {
        setError('Enter a valid per-100 g value for ' + nutrientLabel[key] + '.');
        return;
      }
      per100[key] = n;
    }
    const food: Food = {
      id: randomUUID(),
      name: name.trim(),
      per100,
      source: 'Your food label',
    };
    onChange({ ...value, foods: [...value.foods, food] });
    choose(food);
  }
  function addRecipe() {
    try {
      const food = makeRecipe(randomUUID(), name, parts, Number(yieldWeight));
      onChange({ ...value, foods: [...value.foods, food] });
      choose(food);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  if (mode === 'barcode' || mode === 'photo')
    return (
      <FoodScanner
        initial={mode}
        foods={all}
        back={() => change('diary')}
        search={() => {
          setQuery('');
          change('search');
        }}
        choose={(list) => {
          setQueue(list.slice(1));
          confirmPhotoMatch(list[0]);
        }}
      />
    );
  const mealSelector = (
    <Row>
      {meals.map((m) => (
        <Button key={m} title={m} active={meal === m} onPress={() => setMeal(m)} />
      ))}
    </Row>
  );
  const palette = useTrainingPalette();
  const foodButtons = (foods: Food[], action: (f: Food) => void) => (
    <View>
      {foods.map((f) => {
        const macro = (v?: number) => (v == null ? 'unknown' : format(v) + ' g');
        return (
          <Target
            key={f.id}
            accessibilityLabel={'Choose ' + f.name}
            onPress={() => {
              action(f);
              if (mode === 'recipe') setQuery(f.name);
            }}
            style={{
              borderBottomWidth: 1,
              borderColor: palette.line,
              minHeight: 62,
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 10,
              gap: 8,
            }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <T style={{ fontWeight: '700' }}>{f.name}</T>
              <T kind="dim">
                Per 100 {f.unit ?? 'g'} · Protein {macro(f.per100.protein)} · Fiber{' '}
                {macro(f.per100.fiber)}
              </T>
            </View>
            <T style={{ fontSize: 24, color: palette.signal }}>+</T>
          </Target>
        );
      })}
    </View>
  );
  const title = {
    diary: 'Food diary',
    search: 'Choose a food',
    portion: 'Food portion',
    custom: 'Custom food',
    recipe: 'Recipe builder',
    barcode: 'Barcode lookup',
    photo: 'Identify a food',
    meal: 'Saved meals',
  }[mode];
  return (
    <Page>
      <T kind="title">{title}</T>
      {mode !== 'diary' && (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button title="Diary" icon="arrow-left" onPress={() => change('diary')} />
        </View>
      )}
      {!!error && <T>{error}</T>}
      {mode === 'diary' && (
        <>
          <DateNav day={date} setDay={setDate} />
          <Button
            primary
            icon="camera"
            title="Scan food · Photo / Barcode / Label"
            onPress={() => change('photo')}
          />
          <Card>
            <T kind="label">DAILY SUMMARY</T>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              {(['protein', 'fiber'] as const).map((key) => (
                <View key={key} style={{ flexGrow: 1, minWidth: 90, gap: 4 }}>
                  <T kind="title">
                    {nutrition[key] === undefined
                      ? entries.length
                        ? '—'
                        : '0 g'
                      : format(nutrition[key]) + ' g'}
                  </T>
                  <T kind="dim">{key === 'protein' ? 'Estimated protein' : 'Fiber'}</T>
                </View>
              ))}
              <View style={{ flexGrow: 1, minWidth: 76, gap: 4 }}>
                <T kind="title">{entries.length}</T>
                <T kind="dim">Food entries</T>
              </View>
            </View>
            {!entries.length && (
              <T kind="dim">No foods logged for this day. Scan a meal or add it by hand.</T>
            )}
          </Card>
          <Row>
            <Button
              icon="plus"
              title="Add food"
              onPress={() => {
                setQuery('');
                change('search');
              }}
            />
            <Button
              title="Saved meals"
              icon="bookmark"
              onPress={() => {
                setName('');
                change('meal');
              }}
            />
            <Button
              title="Build recipe"
              onPress={() => {
                setParts([]);
                setName('');
                setGrams('100');
                setYieldWeight('');
                setQuery('');
                change('recipe');
              }}
            />
          </Row>
          {value.entries.some((e) => e.food.scanNote) && (
            <Card>
              <T kind="h">Scan history</T>
              {foodButtons(
                [
                  ...new Map(
                    [...value.entries]
                      .reverse()
                      .filter((e) => e.food.scanNote)
                      .map((e) => [e.food.id, e.food]),
                  ).values(),
                ].slice(0, 6),
                choose,
              )}
            </Card>
          )}
          {meals.map((m) => {
            const items = entries.filter((e) => e.meal === m);
            if (!items.length) return null;
            return (
              <Card key={m}>
                <T kind="h">{m}</T>
                {items.map((e) => (
                  <View key={e.id} style={{ gap: 6 }}>
                    <T>{e.food.name}</T>
                    <T kind="dim">
                      {format(e.grams)} {e.food.unit ?? 'g'} ·{' '}
                      {e.food.per100.protein === undefined
                        ? 'protein unknown'
                        : format((e.food.per100.protein * e.grams) / 100) + ' g ' + tr('Protein')}
                    </T>
                    <Row>
                      <Button title="Edit portion" onPress={() => choose(e.food, e)} />
                      <Button
                        title="Remove"
                        onPress={() =>
                          Alert.alert(tr('Remove food?'), tr(e.food.name), [
                            { text: tr('Keep'), style: 'cancel' },
                            {
                              text: tr('Remove'),
                              style: 'destructive',
                              onPress: () =>
                                onChange({
                                  ...value,
                                  entries: value.entries.filter((item) => item.id !== e.id),
                                }),
                            },
                          ])
                        }
                      />
                    </Row>
                  </View>
                ))}
              </Card>
            );
          })}
          {entries.length > 0 && (
            <Card>
              <T kind="h">Nutrient estimates</T>
              {nutrients.map((k) => (
                <T key={k}>
                  {nutrientLabel[k]} ·{' '}
                  {nutrition[k] === undefined
                    ? 'Incomplete data'
                    : format(nutrition[k]!) + ' ' + nutrientUnits[k]}
                </T>
              ))}
            </Card>
          )}
        </>
      )}
      {mode === 'search' && (
        <>
          <Row>
            <Button
              title="Scan barcode"
              onPress={() => {
                change('barcode');
              }}
            />
            <Button
              title="Identify from photo"
              onPress={() => {
                change('photo');
              }}
            />
            <Button
              title="Custom food"
              onPress={() => {
                setName('');
                setData({});
                change('custom');
              }}
            />
          </Row>
          <Field placeholder="Search foods or recipes" value={query} onChangeText={setQuery} />
          {!query && recent.length > 0 && (
            <Card>
              <T kind="h">Recently logged</T>
              {foodButtons(recent, choose)}
            </Card>
          )}
          <Card>
            <T kind="h">Food catalog</T>
            {shown.length ? (
              foodButtons(shown, choose)
            ) : (
              <T kind="dim">No matches. Try another name or create a custom food.</T>
            )}
          </Card>
        </>
      )}
      {mode === 'portion' && selected && (
        <>
          <Card>
            <T kind="h">{selected.name}</T>
            <Row>
              {(['protein', 'fiber', 'carbs', 'fat'] as const).map((k) =>
                valid && selected.per100[k] != null ? (
                  <Count
                    key={k}
                    value={(number * selected.per100[k]!) / 100}
                    suffix={'g ' + k}
                    style={{ fontSize: 20 }}
                  />
                ) : null,
              )}
            </Row>
            <T kind="dim">{selected.source}</T>
            {!!selected.imageUrl && (
              <Image
                style={{ height: 140 }}
                resizeMode="contain"
                source={{ uri: selected.imageUrl }}
              />
            )}
            {!!selected.scanNote && (
              <>
                <T>{selected.scanNote}</T>
                <T>Estimates per 100 {selected.unit ?? 'g'} · Check the package</T>
                {nutrients.map((k) =>
                  selected.per100[k] !== undefined ? (
                    <T key={k}>
                      {nutrientLabel[k]} · {format(selected.per100[k]!)} {nutrientUnits[k]}
                    </T>
                  ) : null,
                )}
                <T kind="dim">
                  Missing values are unknown. Check the original label for allergens.
                </T>
                <Button
                  title="Correct food"
                  onPress={() => {
                    setQuery('');
                    change('search');
                  }}
                />
              </>
            )}
            {!!selected.serving && <T>Reference serving · {selected.serving}</T>}
            {!!selected.ingredientText && <T>Ingredients · {selected.ingredientText}</T>}
            {!!selected.allergens && <T>Declared allergens · {selected.allergens}</T>}
            {queue.length > 0 && <T>Next · {queue[0].name}</T>}
            {!!selected.url && (
              <Button
                title="View nutrition source"
                onPress={() =>
                  void Linking.openURL(selected.url!).catch(() =>
                    setError('Could not open source.'),
                  )
                }
              />
            )}
            {!!selected.ingredients && (
              <T>
                {selected.ingredients.map((p) => format(p.grams) + ' g ' + p.food.name).join(' · ')}
              </T>
            )}
            <T>Portion ({selected.unit ?? 'g'})</T>
            <T kind="dim">
              Check the unit against the package before logging. For a mixed dish, choose a matching
              recipe or add the ingredients separately.
            </T>
            <Field
              keyboardType="decimal-pad"
              value={grams}
              onChangeText={setGrams}
              accessibilityLabel={'Portion in ' + (selected.unit ?? 'g')}
            />
            {valid &&
              nutrients
                .filter((k) => k !== 'protein' && k !== 'fiber' && selected.per100[k] !== undefined)
                .map((k) => (
                  <T key={k}>
                    {nutrientLabel[k]} · {format((selected.per100[k]! * number) / 100)}{' '}
                    {nutrientUnits[k]}
                  </T>
                ))}
          </Card>
          {valid && (
            <Card>
              <T kind="h">Food mentor</T>
              {(['protein', 'fiber'] as const).map((key) => (
                <T key={key}>
                  {tr(nutrientLabel[key])} ·{' '}
                  {selected.per100[key] === undefined
                    ? tr('Amount unavailable')
                    : format((selected.per100[key]! * number) / 100) + ' g'}
                </T>
              ))}
              <T kind="dim">
                These estimates cover the portion you entered. A photo cannot measure the serving or
                identify every ingredient.
              </T>
              <T>
                {selected.per100.protein !== undefined && selected.per100.protein >= 8
                  ? 'For a meal, try pairing this with rice or roti and a vegetable or fruit you enjoy.'
                  : selected.per100.fiber !== undefined && selected.per100.fiber >= 3
                    ? 'Try this alongside a protein food you enjoy, such as curd, tofu, eggs or dal.'
                    : 'For a meal, you could add dal or beans for protein and fiber, or pair this with curd and fruit.'}
              </T>
              <T kind="dim">
                Choose portions that fit your appetite. A snack can be just one food.
              </T>
            </Card>
          )}
          {mealSelector}
          <Button
            active
            disabled={!valid}
            title={entryId ? 'Save changes' : 'Confirm food entry'}
            onPress={log}
          />
        </>
      )}
      {mode === 'custom' && (
        <Card>
          <Field placeholder="Food name" maxLength={120} value={name} onChangeText={setName} />
          <T>Copy the values per 100 g from the label. Leave unavailable nutrients blank.</T>
          {nutrients.map((k) => (
            <View key={k}>
              <T>
                {nutrientLabel[k]} ({nutrientUnits[k]})
              </T>
              <Field
                keyboardType="decimal-pad"
                accessibilityLabel={nutrientLabel[k]}
                value={data[k] ?? ''}
                onChangeText={(v) => setData({ ...data, [k]: v })}
              />
            </View>
          ))}
          <Button primary title="Save custom food" onPress={makeCustom} />
        </Card>
      )}
      {mode === 'recipe' && (
        <>
          <Card>
            <Field placeholder="Recipe name" maxLength={120} value={name} onChangeText={setName} />
            <T>Add weighed ingredients, then enter the weight of the finished dish.</T>
            <Field placeholder="Search ingredients" value={query} onChangeText={setQuery} />
            {foodButtons(
              Array.from(
                new Map(
                  [...(query ? [] : recent), ...shown]
                    .filter((f) => !f.ingredients && f.unit !== 'ml')
                    .map((f) => [f.id, f]),
                ).values(),
              ).slice(0, query ? 8 : 4),
              setRecipeFood,
            )}
            <T>{recipeFood.name}</T>
            <Field
              keyboardType="decimal-pad"
              accessibilityLabel="Ingredient grams"
              value={grams}
              onChangeText={setGrams}
            />
            <Button
              title="Add ingredient"
              disabled={!valid}
              onPress={() => setParts([...parts, { food: recipeFood, grams: number }])}
            />
          </Card>
          <Card>
            <T kind="h">Ingredients</T>
            {parts.map((p, i) => (
              <Button
                key={i}
                title={
                  p.grams +
                  ' ' +
                  (p.food.unit ?? 'g') +
                  ' ' +
                  tr(p.food.name) +
                  ' · ' +
                  tr('Remove')
                }
                onPress={() => setParts(parts.filter((_, index) => index !== i))}
              />
            ))}
            <Field
              placeholder="Finished dish weight (g)"
              keyboardType="decimal-pad"
              value={yieldWeight}
              onChangeText={setYieldWeight}
            />
            <Button active title="Save recipe" onPress={addRecipe} />
          </Card>
        </>
      )}
      {mode === 'meal' && (
        <>
          {mealSelector}
          <Card>
            <T kind="h">
              {tr('Save meal')} · {tr(meal)}
            </T>
            <Field placeholder="Meal name" maxLength={120} value={name} onChangeText={setName} />
            <Button
              title="Save meal from this day"
              disabled={!name.trim() || !entries.some((e) => e.meal === meal)}
              onPress={() => {
                onChange({
                  ...value,
                  savedMeals: [
                    ...value.savedMeals,
                    {
                      id: randomUUID(),
                      name: name.trim(),
                      portions: entries
                        .filter((e) => e.meal === meal)
                        .map(({ food, grams }) => ({ food, grams })),
                    },
                  ],
                });
                setName('');
              }}
            />
          </Card>
          {value.savedMeals.map((m) => (
            <Card key={m.id}>
              <T kind="h">{m.name}</T>
              <T kind="dim">
                {m.portions
                  .map((p) => p.grams + ' ' + (p.food.unit ?? 'g') + ' ' + tr(p.food.name))
                  .join(' · ')}
              </T>
              <Row>
                <Button
                  title={tr('Log meal') + ' · ' + tr(meal)}
                  onPress={() => {
                    onChange({
                      ...value,
                      entries: [
                        ...value.entries,
                        ...m.portions.map((p) => ({
                          ...p,
                          id: randomUUID(),
                          date,
                          meal,
                        })),
                      ],
                    });
                    change('diary');
                  }}
                />
                <Button
                  title="Remove saved meal"
                  onPress={() =>
                    onChange({
                      ...value,
                      savedMeals: value.savedMeals.filter((s) => s.id !== m.id),
                    })
                  }
                />
              </Row>
            </Card>
          ))}
        </>
      )}
    </Page>
  );
}
