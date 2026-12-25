import { ingredients } from './foods';
import { makeRecipe } from './model';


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
