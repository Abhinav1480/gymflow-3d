import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const [mode, ...files] = process.argv.slice(2);
if (mode === 'compare') {
  assert.equal(files.length, 2);
  const [left, right] = files.map(file => JSON.parse(readFileSync(file, 'utf8')));
  for (const channel of ['production', 'preview']) {
    const a = left[channel], b = right[channel];
    const keys = new Set([...Object.keys(a.sources), ...Object.keys(b.sources)]);
    for (const key of keys) {
      if (a.sources[key] !== b.sources[key]) {
        console.error(channel, key, a.sources[key] ?? 'absent', b.sources[key] ?? 'absent');
      }
    }
    assert.equal(a.runtimeVersion, b.runtimeVersion, channel + ' runtime mismatch');
    console.log(channel, a.runtimeVersion);
  }
} else {
  assert.equal(mode, 'generate');
  assert.equal(files.length, 1);
  const cwd = fileURLToPath(new URL('../../mobile/', import.meta.url));
  const report = {};
  for (const channel of ['production', 'preview']) {
    const result = JSON.parse(execFileSync(process.execPath, [
      'node_modules/expo-updates/bin/cli.js', 'runtimeversion:resolve',
      '--platform', 'android', '--workflow', 'managed',
    ], {
      cwd, env: {...process.env, GYMFLOW_UPDATE_CHANNEL: channel, NODE_ENV: 'production'},
      encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    }));
    assert.match(result.runtimeVersion, /^[0-9a-f]{40,64}$/);
    const sources = Object.fromEntries(result.fingerprintSources
      .filter(source => source.hash)
      .map(source => [source.type + ':' + (source.id ?? source.filePath), source.hash]));
    report[channel] = {runtimeVersion: result.runtimeVersion, sources};
    console.log(channel, result.runtimeVersion);
  }
  writeFileSync(files[0], JSON.stringify(report, null, 2) + '\n');
}
