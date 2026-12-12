import React, { useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import type { Permission } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { Body, Button, Card, Label } from '../ui';
import type { Session } from '../trainingModel';

const health = requireOptionalNativeModule<{
  exportWorkout(
    id: string,
    name: string,
    started: number,
    ended: number,
    duration: number,
    pauses: string,
  ): Promise<void>;
}>('GymFlowVision');
export function HealthExport({ history }: { history: Session[] }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [expanded, setExpanded] = useState(false),
    [selected, setSelected] = useState('');
  const available =
    health &&
    (Platform.OS === 'ios' ||
      (Platform.OS === 'android' && Number(Platform.Version) >= 34));
  if (!available) return null;
  const sessions = history
    .filter(
      (s) =>
        s.ended && s.ended > s.started && s.items.some((i) => i.records.length),
    )
    .sort((a, b) => b.started - a.started);
  const choice = sessions.find((s) => s.id === selected);
  const system = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';
  async function send() {
    if (!choice?.ended || !health || busy) return;
    setBusy(true);
    setMessage('');
    try {
      if (Platform.OS === 'android') {
        const permission =
          'android.permission.health.WRITE_EXERCISE' as Permission;
        if (
          (await PermissionsAndroid.request(permission)) !==
          PermissionsAndroid.RESULTS.GRANTED
        )
          throw Error(
            'Exercise write permission was declined. Open Health Connect permissions to enable it.',
          );
      }
      await health.exportWorkout(
        choice.id,
        choice.name,
        choice.started,
        choice.ended,
        choice.elapsedMs,
        JSON.stringify(choice.pauses ?? []),
      );
      setMessage('Session exported to ' + system + '.');
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : 'Could not export the workout.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Label>CONNECTED FITNESS APPS</Label>
      <Body>
        Share a finished session with {system} for use by compatible fitness and
        wearable apps.
      </Body>
      <Button
        secondary
        title={expanded ? 'Close export' : 'Choose a workout to export'}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded && (
        <>
          {!sessions.length && (
            <Body>Complete a session with a recorded set to export it.</Body>
          )}
          {sessions.map((s) => (
            <Button
              secondary={s.id !== selected}
              disabled={busy}
              key={s.id}
              title={s.name + ' · ' + new Date(s.started).toLocaleDateString()}
              onPress={() => {
                setSelected(s.id);
                setMessage('');
              }}
            />
          ))}
          {choice && (
            <>
              <Body>
                Export the name and session timing for {choice.name} on{' '}
                {new Date(choice.started).toLocaleString()}.
              </Body>
              <Button
                disabled={busy}
                title={busy ? 'Exporting…' : 'Export to ' + system}
                onPress={send}
              />
            </>
          )}
          {!!message && <Body>{message}</Body>}
        </>
      )}
    </Card>
  );
}
