export interface Point {
  name: string;
  x: number;
  y: number;
  confidence: number;
}
export type Pattern = 'Squat' | 'Curl';
export type Phase = 'unknown' | 'extended' | 'flexed';
export interface RepState {
  angle?: number;
  side?: string;
  phase: Phase;
  reps: number;
  confidence: number;
  feedback: string;
}
export function advancePose(
  points: Point[],
  pattern: Pattern,
  aspect: number,
  previous: RepState,
): RepState {
  const joints = pattern === 'Squat' ? ['Hip', 'Knee', 'Ankle'] : ['Shoulder', 'Elbow', 'Wrist'];
  const sides = ['left', 'right'].map((side) =>
    joints.map((j) => points.find((p) => p.name === side + j)),
  );
  const quality = (ps: (Point | undefined)[]) => Math.min(...ps.map((p) => p?.confidence ?? 0));
  const best = sides.sort((a, b) => quality(b) - quality(a))[0];
  const confidence = quality(best);
  if (confidence < 0.55)
    return {
      ...previous,
      angle: undefined,
      side: undefined,
      phase: 'unknown',
      confidence,
      feedback: 'Keep the working joints in view. Try a side angle.',
    };
  const [a, b, c] = best as Point[];
  const ax = (a.x - b.x) * aspect,
    ay = a.y - b.y,
    cx = (c.x - b.x) * aspect,
    cy = c.y - b.y;
  const length = Math.hypot(ax, ay) * Math.hypot(cx, cy);
  if (length < 0.0001)
    return {
      ...previous,
      angle: undefined,
      side: undefined,
      phase: 'unknown',
      confidence: 0,
      feedback: 'Move the camera far enough back to see the joints.',
    };
  const angle =
    (Math.acos(Math.max(-1, Math.min(1, (ax * cx + ay * cy) / length))) * 180) / Math.PI;
  const flexed = pattern === 'Squat' ? 125 : 90;
  const side = a.name.startsWith('left') ? 'left' : 'right';
  let phase: Phase = previous.side && previous.side !== side ? 'unknown' : previous.phase;
  if (angle < flexed && phase === 'extended') phase = 'flexed';
  if (angle > 155) phase = 'extended';
  return {
    phase,
    angle,
    side,
    reps:
      previous.reps +
      ((!previous.side || previous.side === side) &&
      previous.phase === 'flexed' &&
      phase === 'extended'
        ? 1
        : 0),
    confidence,
    feedback:
      phase === 'unknown'
        ? 'Stand comfortably in view to begin.'
        : phase === 'flexed'
          ? 'Bent position detected. Move at your own pace.'
          : 'Extended position detected. Keep the movement comfortable.',
  };
}
