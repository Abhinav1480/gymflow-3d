# Cloud setup

GYMFLOW keeps an encrypted local journal on each installation. To enable accounts and sync, create a Supabase project and enable email/password authentication under **Authentication → Sign In / Providers**. Configure the project’s email sender and confirmation settings before inviting users.

## PostgreSQL

Run these files in order in the Supabase SQL editor, using the project database owner.

1. [001_journals.sql](migrations/001_journals.sql) installs the versioned journal, account-deletion RPC, and owner access policy.
2. [002_journal_relations.sql](migrations/002_journal_relations.sql) seeds the exercise library and projects current and future journals into relational records.
3. [003_push_devices.sql](migrations/003_push_devices.sql) installs private device registration, removal and rate limiting for test notifications.

The mobile client writes exclusively through `commit_journal`. A revision conflict returns PostgreSQL error `PT409`. The app can then restore the server copy. Row-level security permits each signed-in user to read their own projections. The projection runs in the same transaction as the journal update. A failed constraint leaves the previous journal intact. Custom exercise IDs referenced by historical records remain available even after the user removes their definition.

Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the mobile build environment. The second variable accepts the Supabase public client key. Keep privileged database and Expo credentials on the server.

## Remote notifications

1. Link the mobile app to your EAS project. Use the project ID assigned by EAS in the Expo app configuration under `extra.eas.projectId`. Configure Firebase Cloud Messaging v1 credentials for Android or Apple Push Notification service credentials for iOS. Include the matching Android Firebase configuration in the native build. [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
2. From the `backend` directory, deploy the included function using `supabase functions deploy push-test --project-ref YOUR_PROJECT_REF`. Keep the same project for auth and the database. The function forwards the signed-in user's bearer token and the public client key to the database. If your project uses new signing keys and the gateway rejects valid JWTs, deploy using `--no-verify-jwt`. The database still validates the JWT and verifies device ownership before authorizing a send. [Supabase function authorization](https://supabase.com/docs/guides/functions/auth)
3. If Expo enhanced push security is enabled, set the Edge Function secret `EXPO_ACCESS_TOKEN` through the Supabase dashboard. The function uses the project-provided `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
4. Install a credentialed native build on a physical device, sign in, grant permission and register it under Profile. Send a test notification and check it in the system notification tray. A successful HTTP 202 response means Expo accepted the ticket. Arrival on the phone needs a separate check. [Expo delivery tickets and receipts](https://docs.expo.dev/push-notifications/sending-notifications/)

The function accepts POST requests with JSON `{"device_token":"ExpoPushToken[...]"}` and a signed-in user bearer token. Messages have a fixed test title and body. Each account can send one test per minute. A registered token cannot be reassigned to another account until it is removed. Planned workouts, recovery, meals, hydration, weekly reviews and timers use the on-device scheduler.

## Run the backend tests

Use Node.js 24 or newer. From `backend`, run `npm ci` and `npm test`. The tests execute all three migrations against embedded PostgreSQL with test auth roles. They exercise ownership rules, existing journal migration, competing stale revisions, transaction rollback, account deletion and device token restrictions. Push handler tests use a mock provider. Hosted Supabase login and end-to-end notification receipt require deployment credentials and a device.


## End-to-end local API check

From the project root, run `node backend/integration/auth.mjs` with Docker running and the mobile dependencies installed. It launches disposable PostgreSQL, Supabase Auth and PostgREST services with loopback-only API ports. The test signs up two accounts, refreshes a session, commits and restores a journal over HTTP, verifies cross-account isolation, rejects a stale revision with HTTP 409 and deletes the accounts. It removes the test network, containers and database volume on completion. Email is auto-confirmed only inside this test.

Migration 004 adds the 330-entry exercise library with current animation references. The private Android release function and deployment credentials are described in [the deployment guide](../docs/DEPLOYMENT.md).
