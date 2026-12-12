const projectPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const repoPattern = /^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/;

module.exports = ({ config }) => {
  const projectId = process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const development = process.env.APP_VARIANT === 'development';
  const channel =
    process.env.GYMFLOW_UPDATE_CHANNEL ||
    (development ? 'development' : 'production');
  const releaseRepo = process.env.GYMFLOW_RELEASE_REPO || '';
  if (projectId && !projectPattern.test(projectId))
    throw Error('EAS_PROJECT_ID must be the linked Expo project UUID.');
  if (!['development', 'preview', 'production'].includes(channel))
    throw Error('Unexpected update channel.');
  if (releaseRepo && !repoPattern.test(releaseRepo))
    throw Error('GYMFLOW_RELEASE_REPO must be owner/repository.');
  if (
    !projectId &&
    (process.env.EAS_BUILD === 'true' ||
      process.env.GYMFLOW_REQUIRE_OTA === '1')
  ) {
    throw Error(
      'Set EAS_PROJECT_ID before building or publishing a connected release.',
    );
  }
  return {
    ...config,
    ...(development
      ? {
          name: 'GYMFLOW Dev',
          scheme: 'gymflow-dev',
          android: { ...config.android, package: 'app.gymflow.training.dev' },
          ios: { ...config.ios, bundleIdentifier: 'app.gymflow.training.dev' },
        }
      : {}),
    runtimeVersion: { policy: 'fingerprint' },
    updates: {
      enabled: !!projectId,
      ...(projectId
        ? {
            url: 'https://u.expo.dev/' + projectId,
            requestHeaders: { 'expo-channel-name': channel },
          }
        : {}),
      // Offline launches proceed immediately. Completed downloads activate on a later launch.
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      useEmbeddedUpdate: true,
    },
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}),
      gymflow: { channel, releaseRepo },
    },
  };
};
