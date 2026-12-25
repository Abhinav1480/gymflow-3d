# GYMFLOW 3D
GYMFLOW is a native Android and iOS fitness journal. Its weekly planner, workout log, 3D trainer, meal diary, recovery check-ins and rule-based assistant run on the phone. A new installation starts with an empty journal and builds a starter plan from onboarding.

[Development builds, OTA deployment and native releases](docs/DEPLOYMENT.md)

## Install on Android

1. Copy the signed ARM64 APK from releases/GYMFLOW-3D.apk to a compatible 64-bit Android phone running Android 7.0 or later. Choose Update when upgrading the original installation.
2. Open the APK using the phone’s Files app. If Android asks, allow that app to install this package. You can turn that permission off afterward.
3. Open **GYMFLOW 3D**, finish the three onboarding screens, and select **Workouts** to edit your week. On a rest day, the dashboard takes you to recovery. You can start another scheduled or custom session from the planner.
4. For a USB installation with Android platform tools, run the following command from the project root.

```sh
adb install -r releases/GYMFLOW-3D.apk
```

A device-only profile works without sign-in. Preserve the local signing certificate for install-over upgrades. To keep a journal before changing to a build with a different signature, use the cloud backup option in a configured build or export a readable copy under **Profile**.

[Android dashboard screenshot](docs/android-home.png) · [Rendered 3D exercise poses](docs/trainer-preview.jpg)

## What to try

| Section | Actions |
| --- | --- |
| Home | Review today’s routine and recorded sets, select a date in the week, open a session and check recent activity. |
| Steps | Start counting and allow Physical activity on Android. Use the phone step sensor where available. Motion estimate requires GYMFLOW open with the display on. Check the last seven days or add missed steps manually. |
| Workouts | Search 330 built-in exercises, filter by equipment and muscle, compare movements, add custom exercises, customize sets and reps, reorder items, duplicate templates and reschedule sessions. |
| Live session | Enter weights and reps, edit sets, listen to cues, change exercises, pause, resume and record a session note. Active sessions survive app restarts. |
| 3D Explore | Play the rigged exercise demonstrations. Orbit, pan, zoom, select a phase or change playback speed. Tap an anatomical region to open matching exercises. See the [rendered pose sheet](docs/trainer-preview.jpg). |
| Nutrition | Search foods, adjust grams, log meals, build recipes and save meals. Scan a packaged-food barcode online or confirm a photo suggestion locally. Nutrient estimates retain their source and use the entered portion. |
| Profile | View analytics, activity history and achievements. Edit preferences, review reminders, export the journal or use the assistant. A chosen completed workout can be written to Apple Health or Android 14+ Health Connect with permission. |
| Recovery | Record sleep, energy, soreness, hydration and notes. Move a session from the planner as needed. |
| Home screen | On Android, long-press the launcher, open **Widgets** and add **GymFlow daily workout**. Tap the widget to open the app. |

The 3D rig uses generated geometry, articulated joints and exercise-specific motion. Every built-in exercise includes written instructions. The camera assistant estimates squat and curl repetitions from observed joint positions. Camera and food-photo analysis run locally. [Trainer construction and review](docs/trainer-assets.md) · [Nutrition and camera sources](mobile/src/wellness/SOURCES.md)

## Build from source

Use Node.js 24, npm and the lockfiles. The native module is auto-linked from `mobile/modules/gymflow-vision`. Expo Go lacks the custom vision module and encrypted SQLite configuration. Use a native build to run the application.

```sh
cd mobile
npm ci
npm run check
npm test
npm run bundle:mobile
```

### Local Android build on Windows

Install JDK 17, Android SDK Platform 36, Build Tools 36.0.0, NDK 27.1.12297006 and CMake 3.22.1. Set `JAVA_HOME` and `ANDROID_HOME`. From the project root after installing mobile dependencies, run the following commands.

```powershell
.\tools\build-android.ps1
.\tools\build-android.ps1 -Bundle
```

The script generates a native project when needed, builds a release with embedded JavaScript, and writes its artifact and checksum into `releases`. The Windows preview signing material is stored under the current user’s LocalAppData directory in `GymFlow3D/signing`. The preview password uses Windows current-user DPAPI. To supply the same original signing key from another protected environment, set `GYMFLOW_KEYSTORE`, `GYMFLOW_KEY_ALIAS`, `GYMFLOW_KEY_PASSWORD` and `GYMFLOW_STORE_PASSWORD` through your signing environment.

### EAS and iOS

This app is linked to the existing @abhinav_1480/gymflow-3d EAS project. Use its established channels for updates. The preview profile requests an Android APK. Production requests a Play App Bundle or iOS archive. iOS distribution needs an Apple Developer team with HealthKit capability and suitable provisioning. Review the encryption questionnaire for SQLCipher when submitting to Apple.

```sh
npx eas-cli login
npx eas-cli init
npx eas-cli build -p android --profile preview
npx eas-cli build -p android --profile production
npx eas-cli build -p ios --profile production
```

For a local iOS development build on macOS with Xcode and CocoaPods, use `npm run ios`. After changing Expo config plugins, regenerate native projects from a clean source checkout. [Expo APK builds](https://docs.expo.dev/build-reference/apk/) · [Local native builds](https://docs.expo.dev/guides/local-app-development/)

## Accounts, persistence and privacy

Local journal and session data use SQLCipher. The database key lives in native secure storage. Each account has a separate journal. Signing in to an empty account can move the device-only journal into that account. Automatic backup uses optimistic revisions. If two devices edit the same journal before syncing, the app preserves the local copy and prompts before restoring the cloud copy. JSON exports are readable files containing the user’s journal.

To enable cloud features, copy `mobile/.env.example` to `mobile/.env`, set the Supabase URL and a **public client key**, apply the three migrations in order and rebuild. The public client key relies on row-level access policies. Keep privileged keys and push-provider credentials on the server. Local reminders use the device scheduler; remote push needs a linked EAS project and platform push credentials. [Backend deployment and tests](backend/README.md)

## Source and verification

- [Native application](mobile/App.tsx), [mobile dependencies](mobile/package.json) and [EAS profiles](mobile/eas.json)
- [Database migrations](backend/migrations) and [notification endpoint](backend/supabase/functions/push-test)
- [Tests, known limits and device acceptance](docs/TESTING.md)
- [Asset and data licensing](docs/ASSETS.md)


