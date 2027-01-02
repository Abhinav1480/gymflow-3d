import { Hydration } from './Milestones';
import { usePalette } from './ui';
import React, { useState } from 'react';
import { View, Switch } from 'react-native';
import { Button, Card, Field, Page, Row, T, ThemeContext } from './trainingUi';
import { DateNav, NutritionDiary } from './wellness/NutritionDiary';
import { applyReminders } from './wellness/notifications';
import { categoryLabels, defaultTimes, localDate, offsetDay } from './wellness/model';
import type { Category, CheckIn, Preferences, WellnessState } from './wellness/model';
export { emptyWellness, getWellnessSummary } from './wellness/model';
export type { WellnessState } from './wellness/model';
type Common = {
  value: WellnessState;
  onChange: (state: WellnessState) => void;
};
export type WellnessProps = Common & {
  startPhoto?: boolean;
  section: 'nutrition' | 'recovery' | 'reminders';
  light?: boolean;
  workoutDays?: number[];
  onPlanner?: () => void;
};
function Recovery({ value, onChange, onPlanner }: { onPlanner?: () => void } & Common) {
  const [day, setDay] = useState(localDate);
  const record = value.recovery[day] ?? {};
  return (
    <Page>
      <T kind="title">Recovery journal</T>
      <DateNav day={day} setDay={setDay} />
      <CheckInForm
        key={day}
        record={record}
        onSave={(r) => onChange({ ...value, recovery: { ...value.recovery, [day]: r } })}
      />
      <Card>
        <T kind="h">A little movement, if it feels good</T>
        <T kind="dim">
          Try a seated shoulder roll or gentle ankle circles. Move slowly within a comfortable
          range. Rest is an option.
        </T>
        {onPlanner && <Button title="Adjust workout schedule" onPress={onPlanner} />}
      </Card>
      <Card>
        <T kind="h">Past seven days</T>
        {Array.from({ length: 7 }, (_, i) => offsetDay(day, -i)).map((d) => {
          const r = value.recovery[d];
          return (
            <T key={d}>
              {d.slice(5)} ·{' '}
              {r
                ? [
                    r.sleep !== undefined ? r.sleep + ' h sleep' : '',
                    r.energy,
                    r.water ? r.water + ' ml water' : '',
                    r.activity,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Check-in recorded'
                : 'No check-in'}
            </T>
          );
        })}
      </Card>
    </Page>
  );
}
function CheckInForm({ record, onSave }: { record: CheckIn; onSave: (r: CheckIn) => void }) {
  const [sleep, setSleep] = useState(record.sleep === undefined ? '' : String(record.sleep)),
    [energy, setEnergy] = useState(record.energy ?? ''),
    [soreness, setSoreness] = useState(record.soreness ?? '');
  const [water, setWater] = useState(String(record.water ?? 0)),
    [note, setNote] = useState(record.note ?? ''),
    [activity, setActivity] = useState(record.activity ?? '');
  const [message, setMessage] = useState('');
  function save() {
    if (
      (sleep.trim() !== '' &&
        (!Number.isFinite(Number(sleep)) || Number(sleep) < 0 || Number(sleep) > 24)) ||
      !/^\d{1,5}$/.test(water)
    ) {
      setMessage('Use 0–24 for sleep hours and whole millilitres for water.');
      return;
    }
    onSave({
      sleep: sleep.trim() === '' ? undefined : Number(sleep),
      energy,
      soreness,
      water: Number(water),
      note: note.trim(),
      activity,
    });
    setMessage('Check-in saved.');
  }
  return (
    <>
      <Card>
        <T kind="label">DAILY CHECK-IN</T>
        <T kind="h">How do you feel?</T>
        <T>Sleep (hours)</T>
        <Field
          accessibilityLabel="Hours slept"
          keyboardType="decimal-pad"
          value={sleep}
          onChangeText={setSleep}
        />
        <T>Energy</T>
        <Row>
          {['Low energy', 'Steady', 'Energized'].map((s) => (
            <Button
              key={s}
              title={s}
              active={energy === s}
              onPress={() => setEnergy(energy === s ? '' : s)}
            />
          ))}
        </Row>
        <T>Muscle soreness</T>
        <Row>
          {['None', 'Mild', 'Noticeable'].map((s) => (
            <Button
              key={s}
              title={s}
              active={soreness === s}
              onPress={() => setSoreness(soreness === s ? '' : s)}
            />
          ))}
        </Row>
        <T>Recovery activity</T>
        <Row>
          {['Rest', 'Gentle walk', 'Mobility', 'Stretching'].map((s) => (
            <Button
              key={s}
              title={s}
              active={activity === s}
              onPress={() => setActivity(activity === s ? '' : s)}
            />
          ))}
        </Row>
        <Field
          placeholder="Journal note"
          multiline
          maxLength={2000}
          value={note}
          onChangeText={setNote}
        />
      </Card>
      <Card>
        <T kind="h">Hydration</T>
        <Hydration ml={Number(water)} />
        <T>Water recorded (ml)</T>
        <Field
          keyboardType="number-pad"
          value={water}
          onChangeText={setWater}
          accessibilityLabel="Water in millilitres"
        />
        <Row>
          {[150, 250, 500].map((n) => (
            <Button
              key={n}
              title={'+' + n + ' ml'}
              onPress={() => setWater(String((Number(water) || 0) + n))}
            />
          ))}
        </Row>
      </Card>
      <Button primary icon="check" title="Save check-in" onPress={save} />
      {!!message && <T>{message}</T>}
    </>
  );
}
function ReminderSettings({
  value,
  onChange,
  workoutDays = [],
}: Common & { workoutDays?: number[] }) {
  const colors = usePalette();
  const [draft, setDraft] = useState<Preferences>(value.reminders),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const change = (p: Preferences) => {
    setDraft(p);
    setMessage('');
  };
  async function save() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await applyReminders(draft, workoutDays);
      onChange({ ...value, reminders: draft });
      setMessage('Reminder settings saved on this device.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not schedule reminders.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <T kind="title">Reminders</T>
      <T kind="dim">Choose the reminders you want on this phone. Times use the device clock.</T>
      <Card>
        <T kind="h">Quiet hours</T>
        <T>
          Reminders scheduled inside this window are skipped. Use the same start and end time for no
          quiet hours.
        </T>
        <Row>
          <View style={{ flex: 1, minWidth: 100, gap: 5 }}>
            <T>From</T>
            <Field
              editable={!busy}
              accessibilityLabel="Quiet hours from"
              value={draft.quietStart}
              onChangeText={(t) => change({ ...draft, quietStart: t })}
              placeholder="21:00"
              maxLength={5}
            />
          </View>
          <View style={{ flex: 1, minWidth: 100, gap: 5 }}>
            <T>Until</T>
            <Field
              editable={!busy}
              accessibilityLabel="Quiet hours until"
              value={draft.quietEnd}
              onChangeText={(t) => change({ ...draft, quietEnd: t })}
              placeholder="08:00"
              maxLength={5}
            />
          </View>
        </Row>
      </Card>
      {(Object.keys(categoryLabels) as Category[]).map((k) => (
        <Card key={k}>
          <Row>
            <Switch
              trackColor={{ false: colors.chart, true: colors.signal }}
              thumbColor={draft.enabled[k] ? colors.accentInk : colors.ink}
              style={{ minHeight: 48 }}
              disabled={busy}
              accessibilityLabel={categoryLabels[k]}
              value={Boolean(draft.enabled[k])}
              onValueChange={(enabled) =>
                change({
                  ...draft,
                  enabled: { ...draft.enabled, [k]: enabled },
                })
              }
            />
            <T kind="h">{categoryLabels[k]}</T>
          </Row>
          {k === 'summary' && <T kind="dim">Every Sunday</T>}
          {k === 'timer' && <T kind="dim">When a rest timer finishes during a workout</T>}
          {k !== 'timer' && draft.enabled[k] && (
            <Field
              editable={!busy}
              maxLength={5}
              accessibilityLabel={categoryLabels[k] + ' time'}
              value={draft.times[k] ?? defaultTimes[k]}
              onChangeText={(t) => change({ ...draft, times: { ...draft.times, [k]: t } })}
            />
          )}
        </Card>
      ))}
      <Button primary title={busy ? 'Saving…' : 'Save reminders'} disabled={busy} onPress={save} />
      {!!message && <T>{message}</T>}
    </Page>
  );
}
export function Wellness({
  section,
  startPhoto = false,
  value,
  onChange,
  light = false,
  workoutDays,
  onPlanner,
}: WellnessProps) {
  return (
    <ThemeContext.Provider value={light}>
      {section === 'nutrition' ? (
        <NutritionDiary
          key={startPhoto ? 'photo' : 'diary'}
          value={value}
          onChange={onChange}
          startPhoto={startPhoto}
        />
      ) : section === 'recovery' ? (
        <Recovery value={value} onChange={onChange} onPlanner={onPlanner} />
      ) : (
        <ReminderSettings value={value} onChange={onChange} workoutDays={workoutDays} />
      )}
    </ThemeContext.Provider>
  );
}
export default Wellness;
