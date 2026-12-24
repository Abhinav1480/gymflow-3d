import {useTranslate,useLocale} from '../language';
import React, { useRef, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { randomUUID } from 'expo-crypto';
import { Button, Card, Field, Page, Row, T } from '../trainingUi';
import { catalog, lookupBarcode } from './catalog';
import { analyzeFrame, foodsForLabels, vision } from './camera';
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
import type {
  Entry,
  Food,
  Meal,
  Nutrition,
  Portion,
  WellnessState,
} from './model';
const format = (v: number) => String(Math.round(v * 10) / 10);
const nutrientLabel = {
  protein: 'Protein',
  carbs: 'Carbohydrate',
  fat: 'Fat',
  fiber: 'Fiber',
  iron: 'Iron',
  calcium: 'Calcium',
  vitaminC: 'Vitamin C',
};
type Mode =
  | 'diary'
  | 'search'
  | 'custom'
  | 'recipe'
  | 'barcode'
  | 'photo'
  | 'portion'
  | 'meal';
type Props = { value: WellnessState; onChange: (v: WellnessState) => void; startPhoto?: boolean };
export function DateNav({
  day,
  setDay,
}: {
  day: string;
  setDay: (d: string) => void;
}) {
  const locale=useLocale();
  return (
    <Row>
      <Button title="Previous day" onPress={() => setDay(offsetDay(day, -1))} />
      <T>
        {new Date(day + 'T12:00:00').toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}
      </T>
      <Button
        title="Next day"
        disabled={day >= localDate()}
        onPress={() => setDay(offsetDay(day, 1))}
      />
    </Row>
  );
}
export function NutritionDiary({ value, onChange, startPhoto = false }: Props) {
  const tr=useTranslate();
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
  const [code, setCode] = useState(''),
    [busy, setBusy] = useState(false),
    [camera, setCamera] = useState(startPhoto && !!vision),
    [ready, setReady] = useState(false);
  const [permission, ask] = useCameraPermissions(),
    ref = useRef<CameraView>(null),
    lock = useRef(false),
    ticket = useRef(0);
  const [error, setError] = useState(''),
    [hints, setHints] = useState<string[]>([]);
  const all = [...value.foods, ...catalog],
    entries = value.entries.filter((e) => e.date === date),
    nutrition = totalNutrients(entries);
  const recent = Array.from(
    new Map(
      [...value.entries].reverse().map((e) => [e.food.id, e.food]),
    ).values(),
  ).slice(0, 6);
  const search = all.filter((f) =>
    f.name.toLowerCase().includes(query.trim().toLowerCase()) || tr(f.name).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const shown = search.slice(0, 60);
  const change = (m: Mode) => {
    ticket.current++;
    setMode(m);
    setError('');
    setCamera(false);
    setReady(false);
    setBusy(false);
    lock.current = false;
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
      selected.id.startsWith('barcode-') &&
      !all.some((f) => f.id === selected.id)
        ? [...value.foods, selected]
        : value.foods;
    onChange({
      ...value,
      foods,
      entries: entryId
        ? value.entries.map((e) => (e.id === entryId ? entry : e))
        : [...value.entries, entry],
    });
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
      if (
        !Number.isFinite(n) ||
        n < 0 ||
        (nutrientUnits[key] === 'g' && n > 100)
      ) {
        setError(
          'Enter a valid per-100 g value for ' + nutrientLabel[key] + '.',
        );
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
  async function enableCamera() {
    try {
      if (mode === 'photo' && !vision)
        throw Error(
          'Use the installed GymFlow build for on-device food recognition.',
        );
      if (!permission?.granted && !(await ask()).granted)
        throw Error(
          'Camera permission is needed. You can also search for a food.',
        );
      setReady(false);
      setError('');
      setCamera(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function barcode(text: string) {
    if (lock.current) return;
    lock.current = true;
    const version = ticket.current;
    setBusy(true);
    setCamera(false);
    setCode(text);
    setError('');
    try {
      const local = value.foods.find((f) => f.id === 'barcode-' + text);
      const food = local ?? (await lookupBarcode(text));
      if (ticket.current === version) choose(food);
    } catch (e) {
      if (ticket.current === version) setError((e as Error).message);
    } finally {
      if (ticket.current === version) {
        setBusy(false);
        lock.current = false;
      }
    }
  }
  async function identify() {
    if (!vision || !ref.current || lock.current) return;
    const version = ticket.current;
    lock.current = true;
    setBusy(true);
    try {
      const model = vision;
      const result = await analyzeFrame(ref.current, (u) => model.labels(u));
      if (ticket.current !== version) return;
      const ids = foodsForLabels(result.result);
      setHints(ids);
      setError(
        ids.length
          ? ''
          : 'No matching food recognized. Search the catalog to continue.',
      );
    } catch (e) {
      if (ticket.current === version) setError((e as Error).message);
    } finally {
      if (ticket.current === version) {
        setBusy(false);
        setCamera(false);
        lock.current = false;
      }
    }
  }
  const mealSelector = (
    <Row>
      {meals.map((m) => (
        <Button
          key={m}
          title={m}
          active={meal === m}
          onPress={() => setMeal(m)}
        />
      ))}
    </Row>
  );
  const foodButtons = (foods: Food[], action: (f: Food) => void) => (
    <Row>
      {foods.map((f) => (
        <Button key={f.id} title={f.name} onPress={() => action(f)} />
      ))}
    </Row>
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
        <Button title="Back to diary" onPress={() => change('diary')} />
      )}
      {!!error && <T>{error}</T>}
      {mode === 'diary' && (
        <>
          <DateNav day={date} setDay={setDate} />
          <Button active title="Identify from photo" onPress={() => {
            setHints([]);
            change('photo');
            setCamera(!!vision && !!permission?.granted);
          }} />
          <Card>
            <T kind="label">DAILY SUMMARY</T>
            <T kind="title">
              {nutrition.protein === undefined
                ? entries.length
                  ? 'Unavailable'
                  : '0 g'
                : format(nutrition.protein) + ' g'}
            </T>
            <T>
              {tr('Estimated protein')} · {tr('Food entries')} {entries.length}
            </T>
            <T kind="dim">
              Different foods bring different nutrients. Record portions that
              reflect what you ate.
            </T>
          </Card>
          <Row>
            <Button
              active
              title="Add food"
              onPress={() => {
                setQuery('');
                change('search');
              }}
            />
            <Button
              title="Saved meals"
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
                      {format(e.grams)} g ·{' '}
                      {e.food.per100.protein === undefined
                        ? 'protein unknown'
                        : format((e.food.per100.protein * e.grams) / 100) +
                          ' g '+tr('Protein')}
                    </T>
                    <Row>
                      <Button
                        title="Edit portion"
                        onPress={() => choose(e.food, e)}
                      />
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
                                  entries: value.entries.filter(
                                    (item) => item.id !== e.id,
                                  ),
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
          {!entries.length && (
            <Card>
              <T kind="h">Your first entry</T>
              <T kind="dim">
                Choose a food or scan a package, then confirm your serving.
              </T>
            </Card>
          )}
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
                setCode('');
                change('barcode');
              }}
            />
            <Button
              title="Identify from photo"
              onPress={() => {
                setHints([]);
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
          <Field
            placeholder="Search foods or recipes"
            value={query}
            onChangeText={setQuery}
          />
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
              <T kind="dim">
                No matches. Try another name or create a custom food.
              </T>
            )}
          </Card>
        </>
      )}
      {mode === 'portion' && selected && (
        <>
          <Card>
            <T kind="h">{selected.name}</T>
            <T kind="dim">{selected.source}</T>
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
                {selected.ingredients
                  .map((p) => format(p.grams) + ' g ' + p.food.name)
                  .join(' · ')}
              </T>
            )}
            <T>Portion weight (g)</T>
            <T kind="dim">Use the weight on the packet or enter your own estimate. For half a packet, use half its weight. For a mixed dish, choose a matching recipe or add the ingredients separately.</T>
            <Field
              keyboardType="decimal-pad"
              value={grams}
              onChangeText={setGrams}
              accessibilityLabel="Portion in grams"
            />
            {valid &&
              nutrients
                .filter((k) => k !== 'protein' && k !== 'fiber' && selected.per100[k] !== undefined)
                .map((k) => (
                  <T key={k}>
                    {nutrientLabel[k]} ·{' '}
                    {format((selected.per100[k]! * number) / 100)}{' '}
                    {nutrientUnits[k]}
                  </T>
                ))}
          </Card>
          {valid && (
            <Card>
              <T kind="h">Food mentor</T>
              {(['protein', 'fiber'] as const).map(key => (
                <T key={key}>{tr(nutrientLabel[key])} · {selected.per100[key] === undefined
                  ? tr('Amount unavailable')
                  : format(selected.per100[key]! * number / 100) + ' g'}</T>
              ))}
              <T kind="dim">These estimates cover the portion you entered. A photo cannot measure the serving or identify every ingredient.</T>
              <T>{selected.per100.protein !== undefined && selected.per100.protein >= 8
                ? 'For a meal, try pairing this with rice or roti and a vegetable or fruit you enjoy.'
                : selected.per100.fiber !== undefined && selected.per100.fiber >= 3
                  ? 'Try this alongside a protein food you enjoy, such as curd, tofu, eggs or dal.'
                  : 'For a meal, you could add dal or beans for protein and fiber, or pair this with curd and fruit.'}</T>
              <T kind="dim">Choose portions that fit your appetite. A snack can be just one food.</T>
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
          <Field
            placeholder="Food name"
            maxLength={120}
            value={name}
            onChangeText={setName}
          />
          <T>
            Copy the values per 100 g from the label. Leave unavailable
            nutrients blank.
          </T>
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
          <Button active title="Save custom food" onPress={makeCustom} />
        </Card>
      )}
      {mode === 'recipe' && (
        <>
          <Card>
            <Field
              placeholder="Recipe name"
              maxLength={120}
              value={name}
              onChangeText={setName}
            />
            <T>
              Add weighed ingredients, then enter the weight of the finished
              dish.
            </T>
            <Field
              placeholder="Search ingredients"
              value={query}
              onChangeText={setQuery}
            />
            {foodButtons(
              shown.filter((f) => !f.ingredients),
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
              onPress={() =>
                setParts([...parts, { food: recipeFood, grams: number }])
              }
            />
          </Card>
          <Card>
            <T kind="h">Ingredients</T>
            {parts.map((p, i) => (
              <Button
                key={i}
                title={p.grams + ' g ' + tr(p.food.name) + ' · '+tr('Remove')}
                onPress={() =>
                  setParts(parts.filter((_, index) => index !== i))
                }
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
            <T kind="h">{tr('Save meal')} · {tr(meal)}</T>
            <Field
              placeholder="Meal name"
              maxLength={120}
              value={name}
              onChangeText={setName}
            />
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
                  .map((p) => p.grams + ' g ' + tr(p.food.name))
                  .join(' · ')}
              </T>
              <Row>
                <Button
                  title={tr('Log meal')+' · '+tr(meal)}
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
      {(mode === 'barcode' || mode === 'photo') && (
        <Card>
          <T>
            {mode === 'photo'
              ? 'A private on-device classifier suggests possible foods. Confirm the dish and enter its weight yourself.'
              : 'Look up a package in Open Food Facts. Only the barcode is sent. Confirm its label before logging.'}
          </T>
          {camera && permission?.granted && (
            <CameraView
              ref={ref}
              style={{ height: 230, borderWidth: 2, borderColor: '#61dc95', borderRadius: 12, overflow: 'hidden', backgroundColor: '#101712' }}
              facing="back"
              onCameraReady={() => setReady(true)}
              onMountError={(e) => {
                setCamera(false);
                setError(e.message);
              }}
              barcodeScannerSettings={{
                barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'itf14'],
              }}
              onBarcodeScanned={
                mode === 'barcode'
                  ? ({ data: text }) => void barcode(text)
                  : undefined
              }
            />
          )}
          {(!camera || !permission?.granted) && (
            <Button
              disabled={busy}
              title="Open camera"
              onPress={enableCamera}
            />
          )}
          {mode === 'photo' && camera && permission?.granted && (
            <Button
              disabled={busy || !ready}
              title={busy ? 'Identifying…' : 'Identify this food'}
              onPress={identify}
            />
          )}
          {mode === 'barcode' && (
            <>
              <Field
                placeholder="Or enter the barcode"
                keyboardType="number-pad"
                value={code}
                onChangeText={setCode}
              />
              <Button
                disabled={busy}
                title={busy ? 'Looking up…' : 'Look up barcode'}
                onPress={() => void barcode(code.trim())}
              />
            </>
          )}
          {mode === 'photo' && hints.length > 0 && (
            <>
              <T kind="h">Possible matches</T>
              {foodButtons(
                all.filter((f) => hints.includes(f.id)),
                confirmPhotoMatch,
              )}
            </>
          )}
          <Button
            title="Search foods instead"
            onPress={() => {
              setQuery('');
              change('search');
            }}
          />
        </Card>
      )}
    </Page>
  );
}
