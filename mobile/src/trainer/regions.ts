export const pickableRegions = [
  'Chest','Upper chest','Front deltoids','Side deltoids','Rear deltoids',
  'Trapezius','Latissimus dorsi','Upper back','Lower back','Biceps',
  'Triceps','Forearms','Abdominals','Obliques','Glutes','Quadriceps',
  'Hamstrings','Calves',
] as const;
export const regionFamilies:Record<string,readonly string[]> = {
  Chest:['Chest','Upper chest'],
  Shoulders:['Front deltoids','Side deltoids','Rear deltoids'],
  'Upper back':['Upper back','Latissimus dorsi','Trapezius'],
  Core:['Abdominals','Obliques'],
};
