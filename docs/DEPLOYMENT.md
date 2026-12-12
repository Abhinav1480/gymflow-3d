# Deploying GYMFLOW 3D

The private GitHub repository is Abhinav1480/gymflow-3d. The existing Expo project is @abhinav_1480/gymflow-3d, ID `16d19367-9004-48a9-b3d0-9aad524fcf91`. Public project identifiers can ship in the client. Deployment tokens and Android signing credentials belong in protected environments.

## Development build on Windows

From `mobile`, install the locked npm dependencies with `npm ci`. The development client and updates module are in the lockfile. To reinstall the SDK-compatible development client, run `npx expo install expo-dev-client`. With JDK 17 and Android SDK 36 configured, run the following in PowerShell. The clean prebuild regenerates the ignored Android project. Keep native adaptations in the checked-in config plugin and native module.

```powershell
$env:APP_VARIANT='development'
$env:GYMFLOW_UPDATE_CHANNEL='development'
npx expo prebuild --clean --platform android
npx expo run:android
npx expo start --dev-client
```

Use `npx expo run:android --device` to choose a connected phone. Repeat the clean prebuild after changes to native packages or app configuration. Clear the development variant before building a release. The separate app ID keeps the development client’s database independent.

## Changes from an agent to a phone

1. Request the feature in the existing GitHub project. Commit the source on a feature branch and open a pull request. CI installs both lockfiles and checks TypeScript, journal migrations, authentication, release authorization, exported bundles and the offline WebGL scenes.
2. Push reviewed changes to `preview`. The deployment job compares Expo’s computed Android runtime with the latest signed preview release manifest. A matching build receives the update through the preview channel. Test using a preview installation.
3. Merge the approved change into `main`. The deployment job checks the merged pull request for a maintainer approval on its final head commit. A maintainer may also run **Preview and production updates** manually on main to approve deployment. Native mismatches open a request for a new binary.
4. Launch a connected production build to check for an update. An available bundle downloads in the background. Open **Profile → Settings → Application updates** to inspect status or request a manual check. A downloaded bundle can activate on a subsequent safe launch. Offline launches use the embedded or previously cached bundle.

## GitHub and Expo credentials

In the repository’s **Settings → Secrets and variables → Actions**, set variable `EAS_PROJECT_ID` to the UUID above. Create a personal access token under the Expo account’s **Settings → Access tokens** and save its value as repository secret `EXPO_TOKEN`. GitHub runners cannot reuse the interactive Windows login. Restrict repository write permissions to trusted maintainers. Set the public Supabase URL and publishable/anon key in the matching EAS environment and GitHub variables when enabling cloud features.

A trusted maintainer can use the existing signed-in EAS CLI to inspect `eas channel:view preview` and `eas channel:view production`. Keep these mapped to their respective branches. To restore an earlier OTA, select a tested update group with the same runtime and channel and use `eas update:republish` from the linked mobile directory. Verify the target branch before confirming and test a relaunch. For a broken native change, build a corrected APK with an increased Android version code and the original certificate.

## Native release

Increment the version and Android version code, add release notes at `docs/release-VERSION.md`, and use the original signing key. Windows builds use the existing DPAPI-protected password in the current user account. With the linked project and channel set, run `tools/build-android.ps1` from PowerShell. The default ABI is arm64-v8a. `-Bundle` creates an Android App Bundle for store distribution.

For GitHub-hosted native compilation, configure secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_PASSWORD` and `ANDROID_KEY_ALIAS` with the original certificate store and credentials. The **Signed Android release** workflow is manual. It compiles the APK and AAB, verifies the APK certificate, extracts runtime metadata and publishes a versioned release. The local signing path works without uploading a private key to GitHub.

Private GitHub downloads require authorized GitHub access. To enable signed-in app users to retrieve a short-lived download URL, deploy `backend/supabase/functions/native-release` on the configured Supabase project. Set function secrets `GYMFLOW_RELEASE_REPO=Abhinav1480/gymflow-3d` and `GYMFLOW_RELEASE_READER` to a fine-grained GitHub token limited to Contents read on this repository. Grant access by setting `gymflow_release_access: true` in the account’s server-managed app metadata. The phone receives a short-lived asset URL. The GitHub token stays in the function.

## Database migrations

Back up the hosted database before migration. Apply migrations 001 through 004 in order for a fresh installation. Existing deployments through 003 need only 004, which updates the shared exercise catalog and keeps private journals and history intact. Run `npm test --prefix backend` for migration and row-level security tests. Future schema updates belong in new numbered migrations. Take an additive approach when older installed clients remain active.

## Free service usage and troubleshooting

Local Gradle and Metro builds consume no EAS Build credits. GitHub-hosted private runners and EAS Update both have monthly allowances. Keep paid overages disabled, leave paid plans unselected, and review usage before triggering release builds. A quota exhaustion or absent token requires operator attention. [Expo plans](https://expo.dev/pricing) · [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

For a missing OTA, check project ID, channel mapping, runtime, repository secret, workflow summary and device connectivity. A mismatch requires the signed native workflow and Android’s installation approval. If Android refuses an upgrade, verify the application ID, increasing version code, ARM64 support and signing certificate. Inspect the checksum before installing. Preserve the existing app installation and its data.
