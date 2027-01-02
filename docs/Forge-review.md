# Forge 1.2.3 | Live Trace

This is a local Android review build on `feature/forge-live-trace`. The app runs on the original React Native Paper architecture. No release or Expo update was published.

[Browse the Android gallery](Forge-Live-Trace.html) · [All 49 PNGs](Forge-screenshots.zip) · [Workout clip](trace/workout.mp4) · [Recovery and Steps clip](trace/milestones.mp4)

## What changed

| Phase | Local commit | Android checks |
| --- | --- | --- |
| 1 | e71ad29 | Shared theme, Barlow figures, traces, reminders and workout state. Installed native libraries here. |
| 2 | 8822dfe | Five destinations, Today rings, editable 8,000-step goal, manual steps and weekly chart. |
| 3 | d18811c | Full-screen workout, repeatable controls, set logging, rest timer and instructions. |
| 4 | 48a1700 | Camera controls, zero-rep state, plate, barcode and label modes. The emulator supplies a test pattern. |
| 5 | 1b01e74 | Progress windows, chart selection, library, detail, food search and recipes. |
| 6 | 297ac3a | 3D selection, profile flow, hydration, award on a saved check-in, Hindi and Telugu navigation. |

All six phase check logs show no TypeScript errors. The 23 automated tests passed after each phase and after final formatting. Screenshots come from the running debug app on an API 35 Android emulator, in the separate `app.gymflow.training.trace` package. Times, dates, sample sets and manually entered steps vary between sessions. No sample entries are bundled into the production journal.

## Technical overview

Expo SDK 54 and React Native 0.81.5 use the original React state and context navigation in `mobile/App.tsx`. The user journal remains in SQLite, with SecureStore for protected preferences and optional Supabase sync. The new step goal uses a separate key, `forge.steps.goal`. The trainer uses the existing WebView and WebGL rig. Expo Camera passes observations to the original Android GymFlowVision module and ML Kit pose detection. The presentation layer interpolates landmarks, and the count uses only observations in `advancePose`. Temporary camera files are removed after analysis.

The original React Native Animated and Expo Haptics remain. Reanimated 3.19.5 is pinned for the legacy renderer, with Gesture Handler 2.28.0 and Skia 2.2.12. Shared gauges, rings, lines and the scan sweep use LiveTrace. Skeleton bones and joint arcs use dedicated Skia primitives. Title transitions use measured positions in the existing custom navigation stack.

## Screen map

The paths below are relative to `mobile/src/`.

| Screen | Implementation |
| --- | --- |
| Startup, journal recovery and achievements | ../App.tsx, Milestones.tsx |
| Header and navigation | Nav.tsx, Scroll.ts |
| Profile setup and editing | Onboarding.tsx |
| Home and coaching review | Home.tsx, Coach.tsx |
| Steps, goal and manual entry | StepsScreen.tsx, StepCounter.tsx, MotionSteps.tsx, Dial.tsx |
| Planner, routine editor and exercise detail | Training.tsx |
| Library, filters, comparison and custom exercise | ExerciseLibrary.tsx |
| Session, log, timer, instructions and review | trainingSessions.tsx, SessionTools.tsx |
| Analytics, calendar and offline assistant | trainingSessions.tsx |
| Muscle map, related exercises and movement studio | Trainer.tsx, trainer/explorer.ts, trainer/controls.ts |
| Camera form check | wellness/FormAssistant.tsx, wellness/Tracking.tsx |
| Food journal, food search, portions, custom foods, recipes and saved meals | wellness/NutritionDiary.tsx |
| Meal, barcode and nutrition label scanner | wellness/FoodScanner.tsx |
| Recovery and reminders | Wellness.tsx, Milestones.tsx |
| Settings, account, sharing and journal tools | ProfileView.tsx |
| Application updates | ApplicationUpdates.tsx |

## Review limits

- Test the signed ARM64 package as an in-place update on a real phone before distribution. Back up the journal first. Keep the old app installed.
- The emulator cannot establish actual pedometer accuracy, haptic feedback, live human pose quality, real meal recognition or frame rate on a physical phone.
- The gallery covers the changed screen families, with representative states. It does not cover every dialog, error case, screen size, accessibility setting or orientation. Some copy remains in English when Hindi or Telugu navigation is selected.
- Food rows use a comparable per-100 g or per-100 ml basis. The plus action opens a portion confirmation. A meal is never silently added.
- The Home hero uses a tilting equipment image. The muscle explorer and exercise viewer are real 3D. The badge animation, title transitions and set confirmation are separate interactions, with reduced-motion fallbacks. Existing achievements are not replayed at launch.

## Final verification

The release build succeeded after shortening the Windows CMake staging path in commit `1300f72`. The same commit neutralized the shorts trim when overlay mode is off. The final npm checks passed all 23 tests. The offline Chrome suite passed all 330 exercise demonstrations and the muscle map at five phases, plus the 16 paired explorer regions, camera, picking, drag, zoom, thumbnails and exercise actions.

| ARM64 APK | Bytes | Version code |
| --- | ---: | ---: |
| Forge 1.2.2 | 87,852,437 | 5 |
| [Forge 1.2.3](../releases/Forge-1.2.3.apk) | 101,080,823 | 6 |
| Increase | 13,228,386 (15.06%) | |

Android build tools verified the package `app.gymflow.training`, launcher label Forge, original certificate and the existing Expo project and production channel. The Skia binary accounts for 9,903,640 compressed bytes of the new APK.

- APK SHA-256 `d1cf0a1e78ca4a18134a28e28d7bae165ba492cc35196cfd2d10a2443af0c916`
- Certificate SHA-256 on both builds `61f265af6eefbafc524936acb53a4c5791ee717c0bd949b4d76d576b5a7b4a32`
