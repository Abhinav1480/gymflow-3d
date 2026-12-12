# Version 1.0 baseline verification

For the 1.1 release see [the upgrade report](UPGRADE-REPORT.md).

The final automated run passed all 18 mobile tests, all four backend tests, the live Auth/PostgREST integration check, and TypeScript. Both mobile platforms produced production Hermes bundles.

## Signed Android APK

A signed release APK installed and launched on a 64-bit Android API 35 emulator. The app ran offline with Metro disconnected. The emulator recorded eight repetitions at zero added load, force-stopped the app, resumed the same session on a cold launch and finished it. A 50 g boiled-egg entry displayed 6.3 g estimated protein. The native viewer rendered two distinct squat phases and switched from front to side. Adding an exercise to a dated plan increased the plan from three exercises and six sets to four exercises and eight sets. The app requested notification permission, Android granted it, and a hydration reminder arrived in the system tray with its next daily occurrence scheduled. The final delivery APK was installed over the previous build and cold-launched offline. It retained the profile, completed session, food entry and date-specific plan. After removing the added exercise and relaunching, the dashboard showed the original three-exercise plan and one completed session. Physical arm64 execution and a 16 KiB-page Android runtime remain untested. [Dashboard screenshot](android-home.png)

The APK contains arm64-v8a and x86_64, embedded Hermes bytecode, SQLCipher, its matching OpenSSL runtime and the OpenSSL license. Android Build Tools verified the APK signature (v2) and ZIP alignment for 16 KiB pages. The minimum Android API is 24 and the target is 36. The APK and its SHA-256 checksum are provided together in the releases folder.

## Automated checks

| Check | Evidence |
| --- | --- |
| TypeScript | Strict checking of the mobile entry point, native component interfaces, trainer, journal and domain logic. Run `npm run check` in `mobile`. |
| Training | Catalog IDs and instructions, preset references, recovery spacing, limitation-aware onboarding, calendar exceptions, recorded-set persistence, pause/resume timing, recorded pause intervals, replacements and offline assistant answers. |
| Nutrition and recovery | Portion and recipe calculations against source data, handling of unavailable nutrients, local diary dates, reminder quiet hours and rescheduling, and confidence-gated repetition counting. |
| Journal storage | Real SQLite statements exercised with adapters for the mobile key store and network. Tested account separation, offline retry, restore, an edit during upload, conflicting revisions and rejection of malformed remote data. |
| Languages | Checked all 54 exercise names and their cues, safety text, muscles and equipment, all 25 food names, selected controls and trainer phases for Hindi and Telugu. |
| 3D rendering | Headless Chromium rendered the 15 exercise stages and muscle explorer at five phases. Tests checked finite transforms, animated movement, contact points, camera/playback state, GPU picking and all 12 selectable regions. [Pose sheet](trainer-preview.jpg) |
| Database | Embedded PostgreSQL ran all three migrations and the prior-data backfill. Assertions cover foreign-key relationships, owner-only reads, restricted writes, derived records, competing commits, transaction rollback, push authorization, rate limiting and account deletion. |
| Live API integration | Used disposable PostgreSQL 16, Supabase Auth and PostgREST. Verified signup, rejection of a wrong password, login, refresh, sign-out, journal commit/restore, two-account isolation, stale revision conflict and deletion. The test used loopback services and synthetic accounts with local email auto-confirmation. |
| Push sender | Tested success, missing authentication, device ownership, rate limits, invalid token retirement and provider failures using a mock provider. |
| Android native module | Compiled the Kotlin module for pose estimation, image labeling, widget updates and Health Connect export. Android resource tooling compiled the widget layouts. |
| iOS | Expo can bundle the iOS JavaScript on Windows. Native project generation, Swift compilation, signing and installation require a suitable macOS/Xcode or EAS build environment. |

## Repeat the checks

Use Node.js 24. Install dependencies with `npm ci` in both `mobile` and `backend`. From the repository root, run:

```powershell
npm run check --prefix mobile
npm test --prefix mobile
npm test --prefix backend
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node mobile/tests/trainer.mjs
node backend/integration/auth.mjs
npm run bundle:mobile --prefix mobile
```

The authentication integration check uses Docker and cleans up its disposable services. APK installation and signing instructions are in the [project README](../README.md).

## Release scope and remaining checks

- The standalone Android build starts in device-only mode. A deployment with hosted accounts and cloud backup needs the project owner’s Supabase configuration at build time. Email delivery and production identity-provider settings are deployment checks.
- Remote notification receipt needs EAS, FCM or APNs credentials and a physical device. Operating-system notification permissions, focus modes and battery settings affect delivery. The server test endpoint submits a single test notification; routine reminders run on the phone.
- The 15 supported 3D demonstrations use an original articulated model. Other exercises have written guidance. Professional review of technique and performance profiling across low-end phones remain outstanding.
- Camera estimates cover squats and curls. General image labels can suggest a limited set of foods. Both the food identity and portion require user confirmation. Real-world recognition accuracy, including across different camera angles and lighting, requires field evaluation.
- Android supports the home-screen widget. For wearable ecosystems, the user can export individual finished sessions to Health Connect or Apple Health. Direct watch capture and an iOS widget extension are outside this build.
- The assistant uses deterministic offline rules. It reads training context and diary totals. User-entered notes, external product names, freeform assistant replies and some secondary copy retain their original language. Workout audio reads exercise cues through the device speech engine.
- A native iPhone build, on-device health export, professional accessibility review and a physical-device performance benchmark remain release checks. Store distribution requires owner-controlled signing and platform review.

