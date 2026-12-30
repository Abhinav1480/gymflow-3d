# Forge muscle explorer

[Front](explorer-qa/front.png) · [Side](explorer-qa/side.png) · [Back](explorer-qa/back.png)

## Mesh map

The [3D asset](../mobile/assets/athlete.glb) is a three-scene GLB. Select **Muscle explorer** in a scene-aware importer to inspect the pieces. The default **Movement studio** scene has one mesh named `Continuous athlete surface` to keep the exercise rig compatible. The explorer shares the same 53,514 positions, normals, indices and 25-joint skeleton. Its neutral mesh is `Suit, head and extremities`. The other 32 meshes are paired below. Left and right refer to the figure's own sides.

| Left mesh | Right mesh | Selection | Triangles L / R |
|---|---|---|---|
| Pectoralis.L | Pectoralis.R | Chest | 743 / 743 |
| Deltoid.L | Deltoid.R | Shoulders | 643 / 643 |
| Biceps.L | Biceps.R | Biceps | 742 / 742 |
| Triceps.L | Triceps.R | Triceps | 978 / 978 |
| Forearm.L | Forearm.R | Forearms | 1,412 / 1,412 |
| RectusAbdominis.L | RectusAbdominis.R | Abs | 634 / 634 |
| Oblique.L | Oblique.R | Obliques | 1,329 / 1,329 |
| Trapezius.L | Trapezius.R | Traps | 790 / 790 |
| Latissimus.L | Latissimus.R | Lats | 1,368 / 1,368 |
| ErectorSpinae.L | ErectorSpinae.R | Lower back | 423 / 423 |
| Gluteal.L | Gluteal.R | Glutes | 555 / 573 |
| Quadriceps.L | Quadriceps.R | Quadriceps | 1,124 / 1,126 |
| Hamstrings.L | Hamstrings.R | Hamstrings | 643 / 643 |
| Calf.L | Calf.R | Calves | 1,451 / 1,451 |
| Neck.L | Neck.R | Neck | 707 / 707 |
| Adductor.L | Adductor.R | Adductors | 471 / 475 |

## Chest press and face

The **Hand pose library** scene contains the closed `PressGrip` mesh. The renderer mirrors this pose at the wrists during the flat dumbbell chest press. Each hand node carries both its grip surface and a local dumbbell attachment. The original rig has two paired-finger joints and a thumb per hand, so the finger bends are sculpted into the press pose. The wrist rotates and moves with the rig. Other exercises retain their original grasp poses.

The short crop uses the same skinned vertices as the scalp, with additional crown height and a tapered dark grey material. A small closed-mouth smile lifts the cheeks and lip corners.

[Both palms](explorer-qa/hands.png) · [Knuckle view](explorer-qa/knuckles.png) · [Full press](explorer-qa/press.png) · [Face and hair](explorer-qa/smile.png)

## How selection works

The GLB stores paired surface patches. The app batches the shared geometry when drawing, then reads the named index ranges during the ID pass. The relief shader refines the boundaries within triangles. In [regions.ts](../mobile/src/trainer/regions.ts), the two chest regions share Chest, three deltoid heads share Shoulders, and the catalog uses Abdominals, Trapezius and Latissimus dorsi for Abs, Traps and Lats. Deep and superficial anatomical layers cannot be isolated independently. The individual serratus slips, deltoid heads and calf heads share the selection of their parent group. Fibres, highlights, shoes, eye details, camera and studio lighting are rendered by the app. A generic GLB viewer will look different.

Tap the name for the index. The native index also includes reset and highlight controls. The offline file uses the same WebGL page with browser controls in place of native sheets. Its exercise list uses the same catalog filters and demonstrations.

## Reference comparison

In the supplied 1024 × 1536 view, the figure extends approximately from row 96 to 1200. The [final front capture](explorer-qa/front.png) extends from about row 92 to 1198, or 72% of the height. The head is about 130 pixels tall, giving roughly 8.5 heads overall. The default camera is about 24 degrees off centre. No real-world measurements were inferred.

| Region | Review |
|---|---|
| Head and neck | Narrower temples, reduced brow, closed lips, tapered neck and diagonal fibres. The face and eyelids remain simpler than the reference. |
| Shoulders and chest | Smaller upper body, clavicles, fanned fibres and a narrow sternum. The outer pec join is still angular in close-up. |
| Arms and hands | Tapered forearms and curved fingers. The rig couples neighbouring fingers and does not articulate every knuckle. |
| Core and hips | Paired abdominal blocks, serratus, V lines and a continuous grey training suit. The suit stays opaque at the pelvis. |
| Legs and feet | Thigh strap, teardrop, kneecaps, two calf heads and a fitted low-top shoe shell. Some tendon joins are visible at high zoom. |
| Back and side | Checked for silhouette, overlap and occlusion. These surfaces were inferred from one three-quarter reference. |

## Reproduce locally

Run `python tools/build-athlete.py` with the existing CC0 base OBJ, NumPy and SciPy to rebuild the asset. Run `node tools/preview-explorer.mjs` to refresh the portable page. Use `node tools/review-explorer.mjs front front Chest 512 768 2` for a reference-size screenshot. The other two camera keys are `side` and `rear`. The tests are `node mobile/tests/explorer.mjs` and `node tools/test-explorer-preview.mjs`. Set CHROME_PATH when using a Chromium installation outside the default Windows location.

The viewer uses a Latin subset of Inter SemiBold from the existing Expo dev menu package under the [SIL Open Font License](../mobile/assets/Inter-OFL.txt).
