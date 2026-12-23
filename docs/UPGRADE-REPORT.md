# GYMFLOW 3D 1.1 upgrade verification

The library contains 330 unique exercise IDs. All 54 original IDs remain available for existing workouts. The new exercise records carry cues, breathing guidance, common mistakes, difficulty, equipment, alternatives and a reference to a registered 3D scene. The original 15 demonstrations remain, the other 39 original exercises now have motion, and all 276 additions have registered demonstrations. There are zero written-only built-in exercises.

| Primary group | Count | Primary group | Count |
| --- | ---: | --- | ---: |
| Chest | 30 | Quadriceps | 25 |
| Upper back | 35 | Hamstrings | 20 |
| Biceps | 25 | Calves | 15 |
| Triceps | 25 | Glutes | 25 |
| Shoulders | 30 | Core | 30 |
| Forearms | 15 | Cardio | 15 |
| Mobility | 25 | Full body | 15 |

## Trainer verification

The connected skinned model has 18,022 vertices, 36,040 triangles and 25 joints. The standalone GLB occupies 1,015,792 bytes. The app reuses one skin across exercises and retains GPU buffers between frames. Chromium software rendering exercised 330 scenes at five positions each. Tests checked finite transforms, visible output, camera and playback controls, finger deformation, foot contact and touch selection of all 18 regions. A separate motion-path test evaluated the 315 new demonstrations at 25 positions per exercise. These checks establish renderer and movement coverage. Individual exercise technique has not received independent professional review, and performance on physical phones has not been benchmarked.

[Matched before-and-after views](trainer-before-after.jpg) · [18 anatomical regions](trainer-regions.jpg) · [Model and performance details](trainer-assets.md)

The renderer builds 45 equipment families from three reusable primitive meshes. They cover nine weight and bar families, nine resistance/accessory families, ten supports and fixtures, thirteen strength stations and four cardio machines. Several machines share a frame with different attachments or movement paths. Each exercise was also reviewed in a rendered contact sheet. [Equipment inventory and visual review](motion-review/README.md)

## Compatibility and data

The PostgreSQL migration test started with an existing journal, applied the catalog migration twice and checked saved workout days, set records, meal totals, account isolation and revision conflicts. All assertions passed. The original regional-language exercise text has regression coverage. Expanded exercise instructions currently use English fallback where translations are unavailable.

The linked Expo project is @abhinav_1480/gymflow-3d. Its preview and production channels point to the corresponding branches. The CI runtime gate rejects a different project, application ID, signer, platform, runtime or channel. The native release workflow also reads the application ID, signing certificate, update channel and runtime directly from an APK before emitting its release manifest.

## Dependency review

At verification, npm reported 19 moderate, three high and zero critical entries in the SDK 54 production dependency tree. The high entries are image-size, postcss and tar. npm proposes a major Expo upgrade for its complete postcss fix. CI reports dependency findings and blocks critical advisories. A version upgrade needs its own compatible native build and regression run.

[Build, update, rollback and credential instructions](DEPLOYMENT.md)


Android WebView 124 testing reproduced the original shader link failure and verified that matching uniform precision restored rendering on the same emulator. The corrected renderer also passed the complete desktop scene sweep.


The final ARM64 Android 1.1.0 build 2 APK is 78,813,452 bytes (78.81 MB, 75.16 MiB). Binary verification confirmed the original certificate, 16 KiB alignment, production channel and runtime 3fd9bd0d384b016502247c49fe8b7e2bc91d5e72. The phone package targets ARM64 devices. Emulator builds are provided separately for testing.
