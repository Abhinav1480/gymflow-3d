import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { TrainingData, Routine } from '../trainingModel';
const native =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<{ syncWidget(json: string): Promise<void> }>(
        'GymFlowVision',
      )
    : null;
const summary = (r: Routine) => ({
  name: r.name.slice(0, 100),
  count: r.items.length,
});
export async function syncWorkoutWidget(
  training?: Pick<TrainingData, 'week' | 'exceptions'> | null,
) {
  if (!native) return;
  const schedule = training
    ? {
        week: training.week.map(summary),
        exceptions: Object.fromEntries(
          Object.entries(training.exceptions).map(([d, r]) => [d, summary(r)]),
        ),
      }
    : null;
  await native.syncWidget(schedule ? JSON.stringify(schedule) : '');
}
