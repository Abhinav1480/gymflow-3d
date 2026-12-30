export const pickableRegions = [
  'Chest','Upper chest','Front deltoids','Side deltoids','Rear deltoids',
  'Trapezius','Latissimus dorsi','Upper back','Lower back','Biceps',
  'Triceps','Forearms','Abdominals','Obliques','Glutes','Quadriceps',
  'Hamstrings','Calves','Neck','Adductors',
] as const;
// The explorer groups related heads, while demonstrations retain the finer labels.
export const explorerGroups: Record<string, readonly string[]> = {
  Chest: ['Chest','Upper chest'],
  Shoulders: ['Front deltoids','Side deltoids','Rear deltoids'],
  Biceps: ['Biceps'], Triceps: ['Triceps'], Forearms: ['Forearms'],
  Abs: ['Abdominals'], Obliques: ['Obliques'], Traps: ['Trapezius','Upper back'],
  Lats: ['Latissimus dorsi'], 'Lower back': ['Lower back'], Glutes: ['Glutes'],
  Quadriceps: ['Quadriceps'], Hamstrings: ['Hamstrings'], Calves: ['Calves'],
  Neck: ['Neck'], Adductors: ['Adductors'],
};
export const explorerNames = Object.keys(explorerGroups);
export const regionFamilies:Record<string,readonly string[]> = {
  Chest:['Chest','Upper chest'],
  Shoulders:['Front deltoids','Side deltoids','Rear deltoids'],
  'Upper back':['Upper back','Latissimus dorsi','Trapezius'],
  Core:['Abdominals','Obliques'],
};
