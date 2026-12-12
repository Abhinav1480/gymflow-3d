import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Use real SQLite statements, with native encryption and HTTP represented by adapters.
const sql = new DatabaseSync(':memory:');
const secure = new Map();
let remote = null,
  onRead,
  onWrite,
  failNext = false;
globalThis.gymflowSQLite = {
  execAsync: async (q) => sql.exec(q),
  runAsync: async (q, ...params) => sql.prepare(q).run(...params),
  getFirstAsync: async (q, ...params) =>
    q.includes('cipher_version')
      ? { cipher_version: 'test-adapter' }
      : sql.prepare(q).get(...params),
};
globalThis.gymflowSecure = secure;
globalThis.gymflowBytes = randomBytes;
globalThis.gymflowCloud = {
  from: () => ({
    select: () => ({
      eq: () => ({
        maybeSingle: async () => {
          if (failNext) {
            failNext = false;
            return { error: Error('Offline') };
          }
          await onRead?.();
          return { data: remote };
        },
      }),
    }),
  }),
  rpc: async (_name, { expected_revision, document }) => {
    if (expected_revision !== (remote?.revision ?? 0))
      return { error: { code: 'PT409' } };
    await onWrite?.();
    remote = { revision: expected_revision + 1, content: document };
    return { data: remote.revision };
  },
};
const modules = {
  'expo-sqlite':
    'export const openDatabaseAsync=async()=>globalThis.gymflowSQLite',
  'expo-secure-store':
    'export const getItemAsync=async k=>globalThis.gymflowSecure.get(k);export const setItemAsync=async(k,v)=>globalThis.gymflowSecure.set(k,v)',
  'expo-crypto':
    'export const getRandomBytesAsync=async n=>globalThis.gymflowBytes(n)',
  '@supabase/supabase-js':
    'export const createClient=()=>globalThis.gymflowCloud',
};
registerHooks({
  resolve(s, c, next) {
    if (modules[s])
      return {
        url: 'data:text/javascript,' + encodeURIComponent(modules[s]),
        shortCircuit: true,
      };
    if (
      s.startsWith('./') &&
      !s.includes('.ts') &&
      c.parentURL?.endsWith('.ts')
    )
      return next(s + '.ts', c);
    return next(s, c);
  },
});
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.invalid';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-public-key';
const { load, save, sync, erase, defaultProfile } = await import(
  '../src/storage.ts'
);
const { initialTraining, startSession } = await import(
  '../src/trainingModel.ts'
);
const { emptyWellness } = await import('../src/wellness/model.ts');
const session = { user: { id: 'one' } };
const fixture = () => ({
  version: 1,
  profile: { ...defaultProfile, name: 'Test' },
  training: initialTraining(),
  wellness: emptyWellness,
  language: 'English',
  light: false,
  playlist: '',
});
test('SQLite resume, account separation, conflict handling and connection retry', async () => {
  const original = fixture();
  original.training.active = startSession(original.training.week[1]);
  original.training.active.items[0].records.push({ at: 12345, kg: 0, reps: 8 });
  await save('one', original);
  assert.deepEqual(await load('one'), original);
  assert.equal(await load('two'), null);
  failNext = true;
  await assert.rejects(sync(session), /Offline/);
  assert.equal(await sync(session), 'saved');
  assert.equal(remote.revision, 1);
  const edited = { ...original, light: true };
  await save('one', edited);
  remote = {
    revision: 2,
    content: { ...original, playlist: 'https://example.org' },
  };
  assert.equal(await sync(session), 'conflict');
  assert.deepEqual(await load('one'), edited);
  assert.equal(await sync(session, true), 'restored');
  assert.deepEqual(await load('one'), remote.content);
  await save('one', original);
  onWrite = async () => {
    await save('one', edited);
    onWrite = null;
  };
  await sync(session);
  assert.equal(await sync(session), 'saved');
  assert.equal(remote.content.light, true);
  remote = { revision: remote.revision + 1, content: original };
  onRead = async () => {
    onRead = null;
    await save('one', edited);
  };
  assert.equal(await sync(session, true), 'restored'); // identical saved content
  remote = { revision: remote.revision + 1, content: edited };
  onRead = async () => {
    onRead = null;
    await save('one', { ...original, playlist: 'https://example.net' });
  };
  assert.equal(await sync(session, true), 'conflict');
  assert.match((await load('one')).playlist, /example.net/);
  const preserved = await load('one');
  remote = { revision: 999, content: { ...original, language: 'unknown' } };
  await assert.rejects(sync(session, true), /damaged/);
  assert.deepEqual(await load('one'), preserved);
  await erase('one');
  assert.equal(await load('one'), null);
});
