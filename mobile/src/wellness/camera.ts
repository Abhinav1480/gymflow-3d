import { requireOptionalNativeModule } from 'expo';
import { File } from 'expo-file-system';
import type { CameraView } from 'expo-camera';
import type { Point } from './pose';
export type Label = { name: string; confidence: number };
export const vision = requireOptionalNativeModule<{
  pose(uri: string): Promise<Point[]>;
  labels(uri: string): Promise<Label[]>;
}>('GymFlowVision');
export async function analyzeFrame<T>(
  camera: CameraView,
  run: (uri: string) => Promise<T>,
  preview = false,
) {
  const frame = await camera.takePictureAsync({
    quality: 0.4,
    shutterSound: false,
    base64: preview,
  });
  if (!frame) throw Error('Camera is still starting.');
  try {
    return {
      result: await run(frame.uri),
      aspect: frame.width / frame.height,
      image:
        preview && frame.base64
          ? 'data:image/jpeg;base64,' + frame.base64
          : undefined,
    };
  } finally {
    const file = new File(frame.uri);
    if (file.exists) file.delete();
  }
}
export function foodsForLabels(labels: Label[]) {
  const matches: Record<string, string[]> = {
    banana: ['173944'],
    apple: ['171688'],
    fruit: ['173944', '171688'],
    egg: ['173424'],
    bread: ['171844'],
    flatbread: ['171844', 'dosa'],
    rice: ['168935', 'idli'],
    chicken: ['171477'],
    fish: ['175168'],
    salmon: ['175168'],
    milk: ['172217'],
    yogurt: ['171284'],
    tofu: ['172475'],
    bean: ['175194', '173757'],
    legume: ['172421', '173757', '175194'],
    nut: ['170567'],
    almond: ['170567'],
    soup: ['sambar', '172421'],
    cheese: ['amul-paneer'],
    oat: ['173904'],
    tomato: ['170457'],
  };
  return Array.from(
    new Set(
      labels.flatMap((l) =>
        Object.keys(matches)
          .filter((k) => l.name.toLowerCase().includes(k))
          .flatMap((k) => matches[k]),
      ),
    ),
  );
}
