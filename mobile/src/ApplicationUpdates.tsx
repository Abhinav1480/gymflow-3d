import React, { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import * as SecureStore from 'expo-secure-store';
import * as Updates from 'expo-updates';
import { Body, Button, Card, Label, Page, Title } from './ui';
import { parsePrivateRelease, parseRelease, releaseLinks, type NativeRelease } from './updateModel';
import { cloud } from './storage';

const lastCheckKey = 'gymflow.lastUpdateCheck';
const settings = Constants.expoConfig?.extra?.gymflow;
const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : String(e);

export function UpdateCheckRecorder() {
  const state = Updates.useUpdates();
  const checked = state.lastCheckForUpdateTimeSinceRestart?.getTime();
  useEffect(() => {
    if (checked && !state.checkError) {
      void SecureStore.setItemAsync(
        lastCheckKey,
        new Date(checked).toISOString(),
      ).catch(() => {});
    }
  }, [checked, state.checkError]);
  return null;
}

export function ApplicationUpdates({
  activeWorkout,
  signedIn,
  prepareRestart,
  back,
}: {
  activeWorkout: boolean;
  signedIn: boolean;
  prepareRestart: () => Promise<void>;
  back: () => void;
}) {
  const state = Updates.useUpdates();
  const [lastCheck, setLastCheck] = useState<string>();
  const [release, setRelease] = useState<NativeRelease>();
  const [privateRelease, setPrivateRelease] = useState(false);
  const [notice, setNotice] = useState('');
  const [releaseStatus, setReleaseStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(true);
  const request = useRef<AbortController | undefined>(undefined);
  const [info, showInfo] = useState(false);
  const infoNative = state.currentlyRunning;
  const repo =
    typeof settings?.releaseRepo === 'string' ? settings.releaseRepo : '';
  const links = releaseLinks(repo, release);
  const build = Application.nativeBuildVersion;
  const legacyLauncher =
    Platform.OS === 'android' &&
    Application.applicationId === 'app.gymflow.training' &&
    /^gymflow\b/i.test(Application.applicationName ?? '');
  const nextNative =
    Platform.OS === 'android' &&
    release &&
    build &&
    release.versionCode > Number(build);
  const activeJob =
    busy || state.isChecking || state.isDownloading || state.isRestarting;

  useEffect(() => {
    mounted.current = true;
    void SecureStore.getItemAsync(lastCheckKey)
      .then((value) => {
        if (mounted.current && value)
          setLastCheck((current) => current ?? value);
      })
      .catch(() => {});
    return () => {
      mounted.current = false;
      request.current?.abort();
    };
  }, []);
  const date = state.lastCheckForUpdateTimeSinceRestart?.getTime();
  useEffect(() => {
    if (date && !state.checkError) {
      const checked = new Date(date).toISOString();
      setLastCheck(checked);
      void SecureStore.setItemAsync(lastCheckKey, checked).catch(() => {});
    }
  }, [date, state.checkError]);

  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      await action();
    } catch (error) {
      if (mounted.current) setNotice(errorMessage(error));
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function fetchPrivate() {
    if (!signedIn || !cloud) throw Error('Sign in to access private releases.');
    const result = await cloud.functions.invoke('native-release', { body: { action: 'latest' } });
    if (result.error) throw Error('Private release access is unavailable. Open release notes in your signed-in GitHub browser.');
    return parsePrivateRelease(result.data, repo);
  }
  async function downloadNative() {
    if (!release || !links?.apk) return;
    if (!privateRelease) return Linking.openURL(links.apk);
    const fresh = await fetchPrivate();
    if (fresh.release.tag !== release.tag || fresh.release.sha256 !== release.sha256 ||
        fresh.release.versionCode !== release.versionCode) {
      throw Error('A different release is available. Check for updates again.');
    }
    if (mounted.current) await Linking.openURL(fresh.apkUrl);
  }
  async function checkNative() {
    if (!links || Platform.OS !== 'android') return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(links.metadata, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      const usePrivate = response.status === 404 && signedIn && !!cloud;
      if (!response.ok && !usePrivate)
        throw Error(
          response.status === 404
            ? 'No public release metadata is available. View releases in your signed-in browser for a private repository.'
            : 'GitHub release information is unavailable (HTTP ' +
                response.status +
                ').',
        );
      const next = usePrivate ? (await fetchPrivate()).release : parseRelease(await response.json());
      if (mounted.current) {
        setPrivateRelease(usePrivate);
        setRelease(next);
        setReleaseStatus(
          next.versionCode > Number(build)
            ? 'A newer Android build is available.'
            : 'Your native build is current.',
        );
        if (!Updates.isEnabled) {
          const stamp = new Date().toISOString();
          setLastCheck(stamp);
          await SecureStore.setItemAsync(lastCheckKey, stamp);
        }
      }
    } catch (error) {
      if (mounted.current)
        setReleaseStatus(
          controller.signal.aborted
            ? 'Release check timed out. Try again when online.'
            : errorMessage(error),
        );
    } finally {
      clearTimeout(timeout);
    }
  }
  async function check() {
    const releaseCheck = checkNative();
    try {
      if (Updates.isEnabled) {
        const result = await Updates.checkForUpdateAsync();
        const stamp = new Date().toISOString();
        if (mounted.current) {
          setLastCheck(stamp);
          setNotice(
            result.isAvailable || result.isRollBackToEmbedded
              ? 'A compatible update is available.'
              : 'No newer compatible update was returned.',
          );
        }
        await SecureStore.setItemAsync(lastCheckKey, stamp);
      }
    } finally {
      await releaseCheck;
    }
  }
  const open = (url: string) => run(() => Linking.openURL(url));
  const restart = () =>
    Alert.alert(
      'Restart Forge?',
      'Your saved journal will reopen after the update.',
      [
        { text: 'Later', style: 'cancel' },
        {
          text: 'Restart',
          onPress: () =>
            void run(async () => {
              await prepareRestart();
              if (mounted.current) await Updates.reloadAsync();
            }),
        },
      ],
    );
  const updateError =
    state.checkError?.message ||
    state.downloadError?.message ||
    infoNative.emergencyLaunchReason;
  const available = state.downloadedUpdate ?? state.availableUpdate;
  const updateNotes =
    available?.type === Updates.UpdateInfoType.NEW
      ? (
          available.manifest as {
            extra?: {
              expoClient?: { extra?: { gymflow?: { releaseNotes?: string } } };
            };
          }
        ).extra?.expoClient?.extra?.gymflow?.releaseNotes
      : undefined;
  return (
    <Page>
      <Button secondary title="Back to profile" onPress={back} />
      <Title>Application updates</Title>
      <Body>
        Forge {Application.nativeApplicationVersion ?? 'Unknown version'} ·
        Build {build ?? 'Unknown'}
      </Body>
      <Card>
        <Label>Compatible app updates</Label>
        <Body>
          {!Updates.isEnabled
            ? 'This installation uses its embedded bundle. A build linked to an Expo project is required for automatic updates.'
            : state.isUpdatePending
              ? 'Downloaded and ready for the next launch.'
              : state.isDownloading
                ? 'Downloading update…'
                : state.isChecking
                  ? 'Checking for an update…'
                  : state.isUpdateAvailable
                    ? 'A compatible update is available.'
                    : 'Updates download in the background and activate on a later launch.'}
        </Body>
        {state.isDownloading && typeof state.downloadProgress === 'number' && (
          <Body>{Math.round(100 * state.downloadProgress)}% downloaded</Body>
        )}
        <Body>
          Last successful check ·{' '}
          {lastCheck
            ? new Date(lastCheck).toLocaleString()
            : 'No check recorded'}
        </Body>
        <Button
          title="Check for updates"
          disabled={activeJob || (!Updates.isEnabled && !links)}
          onPress={() => void run(check)}
        />
        {state.isUpdateAvailable && !state.isUpdatePending && (
          <Button
            title="Download update"
            disabled={activeJob}
            onPress={() =>
              void run(async () => {
                await Updates.fetchUpdateAsync();
              })
            }
          />
        )}
        {state.isUpdatePending && (
          <Button
            title="Restart to apply"
            disabled={activeJob || activeWorkout}
            onPress={restart}
          />
        )}
        {activeWorkout && (
          <Body>
            Your workout is active. Finish it before applying an update.
          </Body>
        )}
        {!!updateNotes && <Body>{updateNotes}</Body>}
        {!!updateError && <Body>{updateError}</Body>}
        {!!notice && <Body>{notice}</Body>}
      </Card>
      <Card>
        <Label>{legacyLauncher ? 'Home screen name' : 'Native release'}</Label>
        {legacyLauncher && (
          <Body>
            This Android installation still uses the old launcher name. If you
            already have Forge.apk, open it in Files and tap Update. Keep the
            current app installed to preserve your journal.
          </Body>
        )}
        <Body>
          {releaseStatus ||
            (links
              ? 'Check GitHub for new Android builds and release notes.'
              : 'No GitHub distribution repository is linked to this build.')}
        </Body>
        {release && (
          <>
            <Body>
              Version {release.version} · Build {release.versionCode} ·{' '}
              {new Date(release.publishedAt).toLocaleDateString()}
            </Body>
            <Body>{release.notes}</Body>
          </>
        )}
        {links && (
          <Button
            secondary
            title="View release notes"
            onPress={() => void open(links.notes)}
          />
        )}
        {nextNative && links?.apk && (
          <>
            <Body>
              Android will ask you to approve installation. Install over your
              current app to keep its journal.
            </Body>
            <Button
              title={legacyLauncher ? 'Download Forge for Android' : 'Download new APK'}
              disabled={activeJob}
              onPress={() => void run(downloadNative)}
            />
            <Body>SHA-256 · {release.sha256}</Body>
          </>
        )}
      </Card>
      <Button
        secondary
        title={
          info ? 'Hide application information' : 'View application information'
        }
        onPress={() => showInfo(!info)}
      />
      {info && (
        <Card>
          <Label>Application information</Label>
          <Body>Application ID · {Application.applicationId}</Body>
          <Body>
            Runtime ·{' '}
            {infoNative.runtimeVersion || 'Unavailable on embedded-only build'}
          </Body>
          <Body>
            Channel ·{' '}
            {infoNative.channel ||
              (Updates.isEnabled ? settings?.channel : 'Unlinked')}
          </Body>
          <Body>
            Running update · {infoNative.updateId || 'Embedded bundle'}
          </Body>
          <Body>
            Update source ·{' '}
            {infoNative.isEmbeddedLaunch
              ? 'Installed application'
              : 'Downloaded update'}
          </Body>
          <Body>
            Update date ·{' '}
            {infoNative.createdAt?.toLocaleString() ??
              'Not supplied by runtime'}
          </Body>
        </Card>
      )}
    </Page>
  );
}
