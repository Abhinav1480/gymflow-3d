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
