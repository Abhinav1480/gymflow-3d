import { Target } from './design';
import Feather from '@expo/vector-icons/Feather';
import { usePalette } from './ui';
import { useTranslate } from './language';
import { Pressable, View } from 'react-native';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Share, Text } from 'react-native';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import type { Session } from '@supabase/supabase-js';
import { cloud, type Journal } from './storage';
import { Page, Card, Button, Label, Title, Body, Choices, Field } from './ui';
import { HealthExport } from './wellness/HealthExport';
import type { Screen } from './Home';
export async function unregisterPush() {
  const token = await SecureStore.getItemAsync('gymflow.push');
  if (token && cloud) {
    const { error } = await cloud.rpc('unregister_push_device', {
      device_token: token,
    });
    if (error) throw error;
    await SecureStore.deleteItemAsync('gymflow.push');
  }
}
export default function ProfileView({
  j,
  update,
  go,
  edit,
  session,
  status,
  sync,
  remove,
  logout,
}: {
  j: Journal;
  update: (j: Journal) => void;
  go: (s: Screen) => void;
  edit: () => void;
  session: Session | null;
  status: string;
  sync: () => Promise<void>;
  remove: () => Promise<void>;
  logout: () => Promise<void>;
}) {
  const palette = usePalette(),
    tr = useTranslate();
  const [email, em] = useState(''),
    [password, pw] = useState(''),
    [playlist, pl] = useState(j.playlist),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState('');
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const auth = async (signup: boolean) => {
    if (!cloud) return;
    const credentials = { email: email.trim(), password };
    const r = signup
      ? await cloud.auth.signUp(credentials)
      : await cloud.auth.signInWithPassword(credentials);
    if (r.error) throw r.error;
    pw('');
    if (!r.data.session) setMsg('Check your email to confirm your account, then sign in here.');
  };
  async function exportJournal() {
    const uri = FS.cacheDirectory + 'gymflow-journal.json';
    await FS.writeAsStringAsync(uri, JSON.stringify(j, null, 2));
    try {
      if (await Sharing.isAvailableAsync())
        await Sharing.shareAsync(uri, { mimeType: 'application/json' });
      else await Share.share({ message: JSON.stringify(j) });
    } finally {
      await FS.deleteAsync(uri, { idempotent: true });
    }
  }
  async function push() {
    if (!cloud || !session) return;
    const id = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    if (!id)
      throw new Error(
        'This build needs an EAS project ID and push credentials. Local reminders are available.',
      );
    if (Platform.OS === 'android')
      await Notifications.setNotificationChannelAsync('gymflow-reminders', {
        name: 'GymFlow reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    const p = await Notifications.requestPermissionsAsync();
    if (!p.granted) throw new Error('Notification permission was declined.');
    const token = (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
    const { error } = await cloud.rpc('register_push_device', {
      device_token: token,
      device_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (error) throw error;
    await SecureStore.setItemAsync('gymflow.push', token);
    setMsg('Remote notifications enabled on this device.');
  }
  return (
    <Page>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            style={{
              backgroundColor: palette.accent,
              width: 54,
              height: 54,
              borderRadius: 27,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: palette.accentInk, fontWeight: '900', fontSize: 22 }}>
              {j.profile.name.trim().slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Label>TRAINING PROFILE</Label>
            <Title>{j.profile.name}</Title>
          </View>
        </View>
        <Body>
          {j.profile.location} training · {j.profile.experience} · {j.profile.duration} minutes
        </Body>
        <Button title="Edit training profile" icon="edit-3" onPress={edit} />
      </Card>
      <Card>
        <Label>TRAINING TOOLS</Label>
        {(
          [
            ['Activity analytics', 'analytics'],
            ['Recovery diary', 'recovery'],
            ['Fitness assistant', 'assistant'],
            ['Camera form assistant', 'form'],
            ['Achievements', 'achievements'],
            ['Reminder schedule', 'reminders'],
          ] as const
        ).map(([title, s], i) => (
          <Target
            key={s}
            accessibilityRole="button"
            style={{ flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 46 }}
            onPress={() => go(s)}
          >
            <Feather
              name={
                (['bar-chart-2', 'moon', 'message-circle', 'video', 'award', 'bell'] as const)[i]
              }
              size={18}
              color={palette.signal}
            />
            <Text style={{ fontWeight: '600', color: palette.ink, flex: 1, fontSize: 15 }}>
              {tr(title)}
            </Text>
            <Feather name="chevron-right" size={16} color={palette.muted} />
          </Target>
        ))}
      </Card>
      <Card>
        <Label>SETTINGS</Label>
        <Button
          secondary
          icon="download-cloud"
          title="Application updates"
          onPress={() => go('updates')}
        />
        <Label>APPEARANCE</Label>
        <Choices
          options={['Dark', 'Light']}
          selected={[j.light ? 'Light' : 'Dark']}
          toggle={(v) => update({ ...j, light: v === 'Light' })}
        />
        <Label>NAVIGATION LANGUAGE</Label>
        <Choices
          options={['English', 'हिन्दी', 'తెలుగు']}
          selected={[j.language]}
          toggle={(v) => update({ ...j, language: v as Journal['language'] })}
        />
      </Card>
      <Card>
        <Label>WORKOUT PLAYLIST</Label>
        <Field placeholder="https://…" value={playlist} onChangeText={pl} autoCapitalize="none" />
        <Button
          secondary
          title="Save playlist link"
          onPress={() => {
            if (playlist && !/^https:\/\/[\w.-]+(?:[/?#]|$)/i.test(playlist.trim())) {
              setMsg('Enter a secure https playlist URL.');
              return;
            }
            update({ ...j, playlist: playlist.trim() });
            setMsg('Playlist saved.');
          }}
        />
        {!!j.playlist && (
          <Button title="Open playlist" onPress={() => run(() => Linking.openURL(j.playlist))} />
        )}
      </Card>
      <HealthExport history={j.training.history} />
      <Card>
        <Label>BACKUP & PRIVACY</Label>
        <Body>
          {session?.user.email ?? 'Local profile'} · {status}
        </Body>
        {cloud ? (
          session ? (
            <>
              <Button secondary title="Sync now" disabled={busy} onPress={() => run(sync)} />
              <Button
                secondary
                title="Enable remote notifications"
                onPress={() => run(push)}
                disabled={busy}
              />
              <Button
                secondary
                title="Send test notification"
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    const token = await SecureStore.getItemAsync('gymflow.push');
                    if (!token) throw new Error('Enable remote notifications first.');
                    const result = await cloud!.functions.invoke('push-test', {
                      body: { device_token: token },
                    });
                    if (result.error) throw result.error;
                    setMsg('Test notification submitted.');
                  })
                }
              />
              <Button
                secondary
                title="Disable remote notifications"
                onPress={() =>
                  run(async () => {
                    await unregisterPush();
                    setMsg('Remote notifications disabled.');
                  })
                }
                disabled={busy}
              />
              <Button secondary title="Sign out" onPress={() => run(logout)} disabled={busy} />
            </>
          ) : (
            <>
              <Body>
                Sign in to restore your private journal or back up this profile to a new account.
              </Body>
              <Field
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={em}
              />
              <Field placeholder="Password" secureTextEntry value={password} onChangeText={pw} />
              <Button
                title="Sign in"
                disabled={busy || !email || !password}
                onPress={() => run(() => auth(false))}
              />
              <Button
                secondary
                title="Create account"
                disabled={busy || !email || password.length < 8}
                onPress={() => run(() => auth(true))}
              />
            </>
          )
        ) : (
          <Body>
            Cloud accounts require a configured Supabase project. Your journal is saved on this
            device.
          </Body>
        )}
        <Button
          secondary
          title="Export my journal"
          onPress={() => run(exportJournal)}
          disabled={busy}
        />
        <Button
          secondary
          title={session ? 'Delete account and journal' : 'Delete local journal'}
          disabled={busy}
          onPress={() =>
            Alert.alert(
              'Delete your journal?',
              session
                ? 'This permanently deletes your cloud account and its journal on this device.'
                : 'This permanently deletes the journal on this device.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => run(remove),
                },
              ],
            )
          }
        />
        {!!msg && <Body>{msg}</Body>}
      </Card>
    </Page>
  );
}
