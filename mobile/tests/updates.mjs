import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseRelease,
  parsePrivateRelease,
  releaseLinks,
  repositoryUrl,
  restartBlock,
} from '../src/updateModel.ts';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const configure = require('../app.config.js');
const base = require('../app.json').expo;
const mockRelease = {
  version: '1.1.0',
  versionCode: 2,
  notes: 'Exercise library update.',
  publishedAt: '2026-12-12T12:00:00Z',
  tag: 'v1.1.0',
  apkName: 'GYMFLOW-3D.apk',
  sha256: 'a'.repeat(64),
};

test('native releases only link to the configured GitHub repository and APK', () => {
  assert.deepEqual(parseRelease(mockRelease), mockRelease);
  const links = releaseLinks('sample-org/sample-app', mockRelease);
  assert.equal(
    links.apk,
    'https://github.com/sample-org/sample-app/releases/download/v1.1.0/GYMFLOW-3D.apk',
  );
  for (const name of [
    'https://example.org',
    'owner/..',
    'owner/name?token=x',
    'bad/repo/extra',
  ])
    assert.equal(repositoryUrl(name), undefined);
  for (const fields of [
    { sha256: 'invalid' },
    { versionCode: 1.5 },
    { versionCode: -1 },
    { tag: '../outside' },
    { apkName: 'https://untrusted.site/file' },
    { publishedAt: 'invalid' },
  ]) {
    assert.throws(() => parseRelease({ ...mockRelease, ...fields }));
  }
});
test('restart only proceeds after workout and backup are idle', () => {
  assert.equal(restartBlock(false, false), undefined);
  assert.match(restartBlock(true, false), /workout/);
  assert.match(restartBlock(false, true), /backup/);
});
test('private download locations belong to the configured repository and GitHub asset host', () => {
  const repo = 'sample-org/sample-app';
  const apkUrl = 'https://release-assets.githubusercontent.com/github-production-release-asset/id?sig=test';
  const response = { repo, apkUrl, release: mockRelease };
  assert.deepEqual(parsePrivateRelease(response, repo), { apkUrl, release: mockRelease });
  for (const overrides of [
    { repo: 'another/app' },
    { apkUrl: 'http://release-assets.githubusercontent.com/id' },
    { apkUrl: 'https://example.org/file' },
    { apkUrl: 'https://release-assets.githubusercontent.com:1234/file' },
    { apkUrl: 'https://user@release-assets.githubusercontent.com/file' },
  ]) assert.throws(() => parsePrivateRelease({ ...response, ...overrides }, repo));
});
test('Expo config links an explicit UUID, isolates development and rejects missing CI credentials', () => {
  const keys = [
    'EAS_PROJECT_ID',
    'GYMFLOW_UPDATE_CHANNEL',
    'GYMFLOW_REQUIRE_OTA',
    'GYMFLOW_RELEASE_REPO',
    'EAS_BUILD',
    'APP_VARIANT',
  ];
  const old = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    keys.forEach((k) => delete process.env[k]);
    const unlinked = { ...base, extra: { ...base.extra, eas: {} } };
    assert.equal(configure({ config: unlinked }).updates.enabled, false);
    assert.equal(configure({ config: base }).updates.enabled, true);
    process.env.GYMFLOW_REQUIRE_OTA = '1';
    assert.throws(() => configure({ config: unlinked }), /EAS_PROJECT_ID/);
    // A test fixture only. This value is never included in application configuration or release builds.
    process.env.EAS_PROJECT_ID = '00000000-0000-4000-8000-000000000001';
    process.env.GYMFLOW_UPDATE_CHANNEL = 'preview';
    const release = configure({ config: base });
    assert.equal(release.runtimeVersion.policy, 'fingerprint');
    assert.equal(
      release.updates.requestHeaders['expo-channel-name'],
      'preview',
    );
    assert.equal(
      release.updates.url,
      'https://u.expo.dev/' + process.env.EAS_PROJECT_ID,
    );
    assert.equal(release.android.package, 'app.gymflow.training');
    process.env.APP_VARIANT = 'development';
    assert.equal(
      configure({ config: base }).android.package,
      'app.gymflow.training.dev',
    );
    assert.equal(configure({ config: base }).scheme, 'gymflow-dev');
  } finally {
    for (const k of keys) {
      if (old[k] === undefined) delete process.env[k];
      else process.env[k] = old[k];
    }
  }
});

