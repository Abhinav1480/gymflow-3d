import { parseJournal } from './journalFormat';
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { createClient, type Session } from '@supabase/supabase-js';
import type { TrainingData, TrainingProfile } from './trainingModel';
import type { WellnessState } from './Wellness';

export interface Profile extends TrainingProfile {
  name: string;
  ageRange: string;
  experience: string;
  equipment: string[];
  location: string;
  days: number[];
  goals: string[];
  activities: string[];
  diet: string;
  duration: number;
  limitations: string;
}
export interface Journal {
  version: 1;
  profile: Profile;
  training: TrainingData;
  wellness: WellnessState;
  light: boolean;
  language: 'English' | 'हिन्दी' | 'తెలుగు';
  playlist: string;
}
export const defaultProfile: Profile = {
  name: '',
  ageRange: '13–17',
  experience: 'Beginner',
  equipment: [],
  location: 'Home',
  days: [1, 3, 5],
  goals: ['Consistency'],
  activities: ['Strength'],
  diet: 'No preference',
  duration: 25,
  limitations: '',
};
let opening: Promise<SQLite.SQLiteDatabase> | undefined;
async function open() {
  let key = await SecureStore.getItemAsync('gymflow.db.key');
  if (!key) {
    const bytes = await Crypto.getRandomBytesAsync(32);
    key = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync('gymflow.db.key', key);
  }
  if (!/^[a-f0-9]{64}$/.test(key))
    throw new Error('The local encryption key could not be read.');
  const db = await SQLite.openDatabaseAsync('gymflow.db');
  await db.execAsync(`PRAGMA key = "x'${key}'";`);
  const cipher = await db.getFirstAsync('PRAGMA cipher_version;');
  if (!cipher)
    throw new Error(
      'Install a native GYMFLOW build with encrypted storage enabled.',
    );
  await db.execAsync(
    'PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS journals(owner TEXT PRIMARY KEY, content TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, dirty INTEGER NOT NULL DEFAULT 1); CREATE TABLE IF NOT EXISTS auth(key TEXT PRIMARY KEY,value TEXT NOT NULL);',
  );
  return db;
}
function db() {
  return (opening ??= open().catch((e) => {
    opening = undefined;
    throw e;
  }));
}
const authStorage = {
  async getItem(key: string) {
    return (
      (
        await (
          await db()
        ).getFirstAsync<{ value: string }>(
          'SELECT value FROM auth WHERE key=?',
          key,
        )
      )?.value ?? null
    );
  },
  async setItem(key: string, value: string) {
    await (
      await db()
    ).runAsync(
      'INSERT OR REPLACE INTO auth(key,value) VALUES(?,?)',
      key,
      value,
    );
  },
  async removeItem(key: string) {
    await (await db()).runAsync('DELETE FROM auth WHERE key=?', key);
  },
};
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publicKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const cloud =
  url?.startsWith('https://') && publicKey
    ? createClient(url, publicKey, {
        auth: {
          storage: authStorage,
          detectSessionInUrl: false,
          autoRefreshToken: true,
          persistSession: true,
        },
      })
    : null;
type Row = { content: string; revision: number; dirty: number };
const row = async (owner: string) =>
  (await db()).getFirstAsync<Row>(
    'SELECT * FROM journals WHERE owner=?',
    owner,
  );
export async function load(owner: string): Promise<Journal | null> {
  const r = await row(owner);
  return r ? parseJournal(JSON.parse(r.content)) : null;
}
export async function save(owner: string, state: Journal) {
  await (
    await db()
  ).runAsync(
    'INSERT INTO journals(owner,content) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET content=excluded.content,dirty=1',
    owner,
    JSON.stringify(state),
  );
}
export async function erase(owner: string) {
  await (await db()).runAsync('DELETE FROM journals WHERE owner=?', owner);
}
export async function sync(
  session: Session,
  restore = false,
): Promise<'saved' | 'restored' | 'current' | 'conflict'> {
  if (!cloud || !url || !publicKey) throw new Error('Cloud service is not configured.');
  // Keep every request in this backup bound to the initiating account during sign-out.
  const account = createClient(url, publicKey, { accessToken: async () => session.access_token });
  const owner = session.user.id;
  const local = await row(owner);
  const { data: remote, error } = await account
    .from('journals')
    .select('revision,content')
    .eq('owner', owner)
    .maybeSingle();
  if (error) throw error;
  if (
    remote &&
    (restore || !local || (!local.dirty && remote.revision !== local.revision))
  ) {
    const body = JSON.stringify(parseJournal(remote.content));
    const store = await db();
    const result = local
      ? await store.runAsync(
          'UPDATE journals SET content=?,revision=?,dirty=0 WHERE owner=? AND content=? AND revision=?',
          body,
          remote.revision,
          owner,
          local.content,
          local.revision,
        )
      : await store.runAsync(
          'INSERT OR IGNORE INTO journals(owner,content,revision,dirty) VALUES(?,?,?,0)',
          owner,
          body,
          remote.revision,
        );
    return result.changes ? 'restored' : 'conflict';
  }
  if (!local) return 'current';
  if (remote && remote.revision !== local.revision) return 'conflict';
  if (!local.dirty) return 'current';
  const { data: next, error: err } = await account.rpc('commit_journal', {
    expected_revision: local.revision,
    document: JSON.parse(local.content),
  });
  if (err) {
    if (err.code === 'PT409') return 'conflict';
    throw err;
  }
  await (
    await db()
  ).runAsync(
    'UPDATE journals SET revision=?,dirty=CASE WHEN content=? THEN 0 ELSE 1 END WHERE owner=? AND revision=?',
    next,
    local.content,
    owner,
    local.revision,
  );
  return 'saved';
}
