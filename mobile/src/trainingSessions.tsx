import { Segments, Empty } from './Shared';
import { SharedTitle } from './SharedTitle';
import { useMotionOff } from './LiveTrace';
import * as Haptics from 'expo-haptics';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue } from 'react-native-reanimated';
import { Stepper, Timer, Guide, Logged, RecordButton } from './SessionTools';
import { LiveTrace } from './LiveTrace';
import { ink } from './theme';
import { Target, Progress, typography } from './design';
import { useTranslate, useLocale } from './language';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import * as Speech from 'expo-speech';
import Trainer, { hasTrainerAnimation } from './Trainer';
import { Button, Card, Field, Page, Row, T, durationText, useColors } from './trainingUi';
import {
  alternatives,
  assistantAnswer,
  dateKey,
  elapsed,
  exercises,
  finishSession,
  numberOfSets,
  offsetDate,
  pauseSession,
  prescription,
  resumeSession,
  sessionItem,
} from './trainingModel';
import type { Session, SessionItem, TrainingData, TrainingProfile } from './trainingModel';
import { Library } from './ExerciseLibrary';
import { cancelRestEnd, scheduleRestEnd } from './wellness/notifications';
import type { Preferences } from './wellness/model';

let restJobs = Promise.resolve();
function syncRestTimer(id: string, end: number | null, settings?: Preferences) {
  restJobs = restJobs
    .then(async () => {
      await cancelRestEnd(id);
      if (end && settings) await scheduleRestEnd(settings, end, id);
    })
    .catch(() => {});
}
export function Live({
  data,
  onChange,
  onExit,
  profile,
  notifications,
}: {
  data: TrainingData;
  onChange: (data: TrainingData) => void;
  onExit: () => void;
  profile: TrainingProfile;
  notifications?: Preferences;
}) {
  const tr = useTranslate(),
    locale = useLocale();
  const s = data.active!,
    item = s.items[s.current],
    all = [...exercises, ...data.custom],
    e = all.find((v) => v.id === item?.exerciseId);
  const [recent, mark] = useState(-1);
  const [now, clock] = useState(Date.now()),
    [reps, setReps] = useState(String(item?.reps ?? 8)),
    [weight, setWeight] = useState('0');
  const [mode, pick] = useState<null | 'add' | 'replace'>(null),
    [edit, setEdit] = useState<number | null>(null),
    [spoken, speak] = useState(false),
    [restLength, setRest] = useState(60);
  useEffect(() => {
    if (s.runningSince === null) return;
    const tick = setInterval(() => clock(Date.now()), 500);
    return () => clearInterval(tick);
  }, [s.runningSince]);
  useEffect(() => {
    setReps(String(item?.reps ?? 8));
    setWeight('0');
    setEdit(null);
    if (spoken && e) Speech.speak(tr(e.name) + '. ' + tr(e.cue), { language: locale });
    return () => {
      void Speech.stop();
    };
  }, [s.current, item?.exerciseId, spoken, locale]);
  const paused = s.runningSince === null,
    remaining = paused ? s.remainingRest : Math.max(0, (s.restUntil ?? 0) - now),
    timerId = 'rest-' + s.id;
  const update = (next: Session) => {
    if (next.restUntil !== s.restUntil) syncRestTimer(timerId, next.restUntil, notifications);
    onChange({ ...data, active: next });
  };
  const replaceItem = (v: SessionItem) => s.items.map((i, j) => (j === s.current ? v : i));
  function next(skip: boolean) {
    update({
      ...s,
      current: Math.min(s.current + 1, s.items.length),
      items: item ? replaceItem({ ...item, skipped: skip }) : s.items,
      restUntil: null,
      remainingRest: 0,
    });
  }
  const valid =
    /^\d+$/.test(reps) &&
    +reps >= 1 &&
    +reps <= 3600 &&
    /^(\d+(\.\d*)?|\.\d+)$/.test(weight) &&
    Number.isFinite(+weight) &&
    +weight >= 0;
  function record() {
    if (!item || !valid || paused) return;
    const at = Date.now(),
      entry = { reps: +reps, kg: +weight, at };
    const records =
      edit === null
        ? [...item.records, entry]
        : item.records.map((r, i) => (i === edit ? { ...entry, at: r.at } : r));
    update({
      ...s,
      items: replaceItem({ ...item, records }),
      restUntil: edit === null && restLength > 0 ? at + restLength * 1000 : s.restUntil,
    });
    if (edit === null) mark(at);
    setEdit(null);
    clock(at);
  }
  function end() {
    Alert.alert(
      tr('End session?'),
      numberOfSets(s)
        ? tr('Your recorded sets and journal will be saved.')
        : tr('You have no recorded sets. This session will be discarded.'),
      [
        { text: tr('Keep session') },
        {
          text: tr('End session'),
          onPress: () => {
            syncRestTimer(timerId, null);
            onChange({
              ...data,
              active: null,
              history: numberOfSets(s) ? [finishSession(s), ...data.history] : data.history,
            });
            onExit();
          },
        },
      ],
    );
  }
  if (mode) {
    const pool = mode === 'replace' && e ? alternatives(e, all, profile) : all;
    return (
      <Library
        header={<Button title="‹ Back to session" onPress={() => pick(null)} />}
        all={pool}
        choosing
        data={data}
        onChoose={(choice) => {
          const addition = sessionItem(prescription(choice.id));
          let items = s.items.slice(),
            current = s.current;
          if (mode === 'add') items.push(addition);
          else if (item.records.length) {
            items.splice(s.current + 1, 0, addition);
            current++;
          } else items[s.current] = addition;
          update({ ...s, items, current, restUntil: null, remainingRest: 0 });
          pick(null);
        }}
      />
    );
  }
  const previous = data.history
    .flatMap((h) => h.items)
    .find((i) => i.exerciseId === e?.id && i.records.length);
  return (
    <Page>
      <Row>
        <Button title="‹ Planner" onPress={onExit} />
        <Button
          icon={paused ? 'play' : 'pause'}
          title={paused ? 'Resume' : 'Pause'}
          active={paused}
          onPress={() => {
            clock(Date.now());
            update(paused ? resumeSession(s) : pauseSession(s));
          }}
        />
        <Button title="End" icon="square" onPress={end} />
      </Row>
      <SharedTitle id={'live-' + s.name}>
        <T kind="label">
          {s.name} · {durationText(elapsed(s, now))} · {numberOfSets(s)}{' '}
          {numberOfSets(s) === 1 ? 'set' : 'sets'} logged
        </T>
      </SharedTitle>
      <T kind="title">{e?.name ?? 'Session review'}</T>
      {e && item ? (
        <>
          <LiveTrace
            label="Session progress"
            fraction={
              numberOfSets(s) /
              Math.max(
                1,
                s.items.reduce((n, i) => n + i.sets, 0),
              )
            }
            height={16}
            stroke={6}
            ticks={Math.min(
              40,
              s.items.reduce((n, i) => n + i.sets, 0),
            )}
          />
          <Timer
            key={s.current}
            remaining={remaining}
            paused={paused}
            seconds={restLength}
            sets={item.records.length}
            planned={item.sets}
          />
          {remaining > 0 && (
            <Button
              title="End rest"
              onPress={() => update({ ...s, restUntil: null, remainingRest: 0 })}
            />
          )}
          <Card>
            <T kind="h">{edit === null ? 'Record a set' : tr('Edit set') + ' ' + (edit + 1)}</T>
            <T kind="dim">
              {item.sets} planned sets × {item.reps} {e.unit} · {item.records.length} logged
            </T>
            {previous && (
              <T kind="dim">
                {tr('Previous session')} ·{' '}
                {previous.records
                  .map((r) => r.reps + ' ' + tr(e.unit) + (r.kg ? ' · ' + r.kg + ' kg' : ''))
                  .join(', ')}
              </T>
            )}
            <Stepper
              value={reps}
              change={setReps}
              label={tr(e.unit === 'sec' ? 'Seconds' : 'Reps')}
            />
            <Stepper value={weight} change={setWeight} label={tr('Load (kg)')} load />
            <RecordButton editing={edit !== null} disabled={!valid || paused} save={record} />
            {edit !== null && <Button title="Cancel" onPress={() => setEdit(null)} />}
            {item.records.map((r, i) => (
              <Logged key={r.at + '-' + i} fresh={recent === r.at}>
                <Button
                  title={
                    tr('Workout set') +
                    ' ' +
                    (i + 1) +
                    '  ·  ' +
                    r.reps +
                    ' ' +
                    tr(e.unit) +
                    '  ·  ' +
                    r.kg +
                    ' kg   ✎'
                  }
                  onPress={() => {
                    setEdit(i);
                    setReps(String(r.reps));
                    setWeight(String(r.kg));
                  }}
                />
              </Logged>
            ))}
          </Card>
          <Guide>
            <T>{e.cue}</T>
            {hasTrainerAnimation(e.id) && <Trainer exercise={e.id} compact />}
            <Card>
              <T kind="label">
                {tr('Exercise')} {s.current + 1} / {s.items.length}
              </T>

              <T>Watch for this mistake · {e.mistake}</T>
              <T kind="dim">
                {e.breathing} {e.safety}
              </T>
              <Row>
                <Button
                  icon={spoken ? 'volume-2' : 'volume-x'}
                  title={spoken ? 'Voice cues on' : 'Voice cues off'}
                  active={spoken}
                  onPress={() => speak(!spoken)}
                />
              </Row>
            </Card>
          </Guide>
          <Card>
            <T kind="label">REST TIMER</T>
            <T kind="h">{remaining > 0 ? durationText(remaining) : 'Ready when you are'}</T>
            <Row>
              {[0, 30, 60, 90, 120].map((n) => (
                <Button
                  key={n}
                  active={restLength === n}
                  title={n ? n + 's' : 'Off'}
                  onPress={() => setRest(n)}
                />
              ))}
            </Row>
          </Card>
          <Row>
            <Button
              icon="arrow-right"
              title={s.current + 1 < s.items.length ? 'Next exercise' : 'Review session'}
              onPress={() => next(false)}
            />
            <Button title="Skip" onPress={() => next(true)} />
            <Button title="Replace" onPress={() => pick('replace')} />
          </Row>
          {s.items[s.current + 1] && (
            <T kind="dim">
              {tr('Up next')} · {all.find((v) => v.id === s.items[s.current + 1].exerciseId)?.name}
            </T>
          )}
        </>
      ) : (
        <Card>
          <T kind="h">Recorded movements</T>
          {s.items.map((it, j) => (
            <Button
              key={j}
              title={
                tr(all.find((v) => v.id === it.exerciseId)?.name ?? it.exerciseId) +
                ' · ' +
                it.records.length +
                ' ' +
                tr('Sets')
              }
              onPress={() => update({ ...s, current: j })}
            />
          ))}
        </Card>
      )}
      <Button title="+ Add exercise" onPress={() => pick('add')} />
      <Card>
        <T kind="h">Session journal</T>
        <Field
          multiline
          value={s.note}
          onChangeText={(note) => update({ ...s, note })}
          maxLength={4000}
          placeholder="How did this session feel?"
        />
      </Card>
      <Button primary={!item} icon="check-circle" title="Finish & save" onPress={end} />
    </Page>
  );
}
export function Coach({
  data,
  profile,
  protein,
}: {
  data: TrainingData;
  profile: TrainingProfile;
  protein?: number;
}) {
  const [q, setQ] = useState(''),
    [messages, setMessages] = useState<{ q: string; a: string }[]>([]);
  function ask(input: string) {
    if (!input.trim()) return;
    setMessages([
      { q: input.trim(), a: assistantAnswer(input, data, profile, protein) },
      ...messages,
    ]);
    setQ('');
  }
  return (
    <Page>
      <T kind="label">OFFLINE ASSISTANT</T>
      <T kind="title">Training companion</T>
      {!messages.length && (
        <T kind="dim">{assistantAnswer('What is my plan today?', data, profile, protein)}</T>
      )}
      <Row>
        {[
          'What is my plan today?',
          'Which exercises train my chest?',
          'When is my next rest day?',
          'How consistent have I been?',
        ].map((s) => (
          <Button key={s} title={s} onPress={() => ask(s)} />
        ))}
      </Row>
      {messages.map((m, i) => (
        <Card key={i}>
          <T kind="label">YOU</T>
          <T>{m.q}</T>
          <T kind="label">FORGE</T>
          <T>{m.a}</T>
        </Card>
      ))}
      <Field
        value={q}
        onChangeText={setQ}
        maxLength={400}
        onSubmitEditing={() => ask(q)}
        placeholder="Ask about your plan or an exercise"
      />
      <Button title="Ask" primary icon="send" disabled={!q.trim()} onPress={() => ask(q)} />
    </Page>
  );
}
export function Insights({ data }: { data: TrainingData }) {
  const [period, setPeriod] = useState(7),
    [selected, select] = useState<string | null>(null),
    [movement, setMovement] = useState(''),
    c = useColors();
  const days = Array.from({ length: period }, (_, i) => dateKey(offsetDate(i - period + 1))),
    all = [...exercises, ...data.custom];
  const entries = data.history.filter((s) =>
      days.includes(dateKey(new Date(s.ended ?? s.started))),
    ),
    grouped = days.map((d) => entries.filter((e) => dateKey(new Date(e.started)) === d));
  const minutes = grouped.map((group) =>
    Math.round(group.reduce((sum, e) => sum + e.elapsedMs / 60000, 0)),
  );
  const records = entries.flatMap((s) => s.items),
    muscles: Record<string, number> = {};
  for (const i of records) {
    const key = all.find((e) => e.id === i.exerciseId)?.muscle ?? 'Custom';
    muscles[key] = (muscles[key] ?? 0) + i.records.length;
  }
  const logged = Array.from(
      new Set(records.filter((i) => i.records.length).map((i) => i.exerciseId)),
    ),
    maxSets = Math.max(1, ...Object.values(muscles));
  const selectedRows = entries.filter(
    (s) =>
      (!selected || selected === dateKey(new Date(s.ended ?? s.started))) &&
      (!movement || s.items.some((i) => i.exerciseId === movement && i.records.length)),
  );
  return (
    <Page>
      <T kind="label">TRAINING INSIGHTS</T>
      <T kind="title">Your progress</T>
      <Segments
        labels={['7 days', '30 days']}
        index={period === 7 ? 0 : 1}
        choose={(i) => {
          setPeriod(i ? 30 : 7);
          select(null);
          setMovement('');
        }}
      />
      <Card>
        <T kind="label">LAST {period} DAYS</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {[
            entries.length,
            grouped.filter((g) => g.length).length,
            entries.reduce((n, e) => n + numberOfSets(e), 0),
          ].map((n, i) => (
            <View key={i} style={{ flexGrow: 1, minWidth: 72, gap: 4 }}>
              <T style={{ ...typography.metric, color: i === 0 ? c.signal : c.ink }}>{n}</T>
              <T kind="dim">{['Sessions', 'Active days', 'Sets logged'][i]}</T>
            </View>
          ))}
        </View>
        <Progress
          c={c}
          label="Active days"
          value={grouped.filter((g) => g.length).length}
          max={period}
        />
        {!entries.length && (
          <Empty
            title="No sessions in this window"
            hint="Finish a workout to add it to your history."
          />
        )}
      </Card>
      <Card>
        <T kind="h">Workout duration</T>
        <T kind="dim">{minutes.reduce((n, m) => n + m, 0)} minutes total · Tap a day for details</T>
        <Trend
          selected={selected}
          minutes={minutes}
          days={days}
          onSelect={(d) => select(selected === d ? null : d)}
        />
        {selected && (
          <T>
            {selected} · {minutes[days.indexOf(selected)] ?? 0} min
          </T>
        )}
      </Card>
      <Card>
        <T kind="h">Activity calendar</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          {days.map((d, i) => (
            <Target
              accessibilityRole="button"
              accessibilityState={{ selected: selected === d }}
              accessibilityLabel={d + ', ' + grouped[i].length + ' sessions'}
              key={d}
              onPress={() => select(selected === d ? null : d)}
              style={{
                alignItems: 'center',
                padding: 5,
                minWidth: 48,
                minHeight: 48,
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: selected === d ? c.accent : c.line,
                borderRadius: 8,
                backgroundColor: grouped[i].length
                  ? c.signal + (minutes[i] > 45 ? '60' : minutes[i] > 20 ? '45' : '28')
                  : c.bg,
              }}
            >
              <T>{Number(d.slice(-2))}</T>
            </Target>
          ))}
        </View>
      </Card>
      <Card>
        <T kind="h">Sets by muscle group</T>
        {Object.entries(muscles)
          .filter(([, n]) => n > 0)
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => (
            <View key={k}>
              <T>
                {k} · {v}
              </T>
              <View
                style={{
                  width: ((100 * v) / maxSets + '%') as `${number}%`,
                  backgroundColor: c.accent,
                  height: 5,
                  borderRadius: 4,
                  marginTop: 4,
                }}
              />
            </View>
          ))}
        {!logged.length && <T kind="dim">Log a set to see its muscle group here.</T>}
      </Card>
      <T kind="h">Exercise history</T>
      <Row>
        <Button title="All exercises" active={!movement} onPress={() => setMovement('')} />
        {logged.map((id) => (
          <Button
            title={all.find((e) => e.id === id)?.name ?? id}
            active={movement === id}
            key={id}
            onPress={() => setMovement(id)}
          />
        ))}
      </Row>
      {movement && (
        <Card>
          <T kind="h">Highest recorded load</T>
          <T>
            {Math.max(
              0,
              ...records
                .filter((i) => i.exerciseId === movement)
                .flatMap((i) => i.records.map((r) => r.kg)),
            )}{' '}
            kg in this period
          </T>
        </Card>
      )}
      {selected && (
        <Button title={'Clear date filter · ' + selected} onPress={() => select(null)} />
      )}
      {selectedRows.map((s) => (
        <Card key={s.id}>
          <T kind="label">{new Date(s.ended ?? s.started).toLocaleDateString()}</T>
          <T kind="h">{s.name}</T>
          <T kind="dim">
            {durationText(s.elapsedMs)} · {numberOfSets(s)} sets
          </T>
          {s.items
            .filter((i) => !movement || i.exerciseId === movement)
            .filter((i) => i.records.length)
            .map((i, j) => {
              const e = all.find((ex) => ex.id === i.exerciseId);
              return (
                <T key={j}>
                  {e?.name} ·{' '}
                  {i.records
                    .map(
                      (r) =>
                        r.reps + ' ' + (e?.unit ?? 'reps') + (r.kg ? ' at ' + r.kg + ' kg' : ''),
                    )
                    .join(', ')}
                </T>
              );
            })}
          {!!s.note && <T kind="dim">{s.note}</T>}
        </Card>
      ))}
      {!selectedRows.length && <T kind="dim">No completed sessions for this selection.</T>}
    </Page>
  );
}
function Trend({
  selected,
  minutes,
  days,
  onSelect,
}: {
  selected: string | null;
  minutes: number[];
  days: string[];
  onSelect: (d: string) => void;
}) {
  const c = useColors(),
    [width, setWidth] = useState(1),
    max = Math.max(1, ...minutes),
    height = 108,
    pad = 10,
    dx = Math.max(0, width - 2 * pad) / Math.max(1, minutes.length - 1);
  const points = React.useMemo(
    () => minutes.map((m, i) => [pad + i * dx, height - pad - ((height - 2 * pad) * m) / max]),
    [width, minutes.join(',')],
  );
  const quiet = useMotionOff(),
    current = useSharedValue(-1),
    index = days.indexOf(selected ?? '');
  const change = (i: number) => {
    onSelect(days[i]);
    if (!quiet) void Haptics.selectionAsync().catch(() => {});
  };
  const length = days.length;
  const scrub = Gesture.Pan()
    .activeOffsetX([-5, 5])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      const i = Math.max(0, Math.min(length - 1, Math.round((e.x - pad) / Math.max(1, dx))));
      if (i !== current.value) {
        current.value = i;
        runOnJS(change)(i);
      }
    })
    .onFinalize(() => {
      current.value = -1;
    });
  const tap = Gesture.Tap().onEnd((e) => {
    runOnJS(change)(Math.max(0, Math.min(length - 1, Math.round((e.x - pad) / Math.max(1, dx)))));
  });
  return (
    <GestureDetector gesture={Gesture.Race(scrub, tap)}>
      <View
        collapsable={false}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: height + 36 }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Minutes trained each day"
        accessibilityValue={{
          text: index < 0 ? 'Select a date' : days[index] + ', ' + minutes[index] + ' minutes',
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          change(
            Math.min(
              length - 1,
              Math.max(0, index + (e.nativeEvent.actionName === 'increment' ? 1 : -1)),
            ),
          )
        }
      >
        {width > 1 && (
          <View style={{ marginTop: 32 }}>
            <LiveTrace
              label="Training duration"
              description={minutes.join(', ') + ' minutes'}
              points={points}
              width={width}
              height={height}
              color={minutes.some(Boolean) ? c.signal : c.line}
              fraction={1}
            />
          </View>
        )}
        {index >= 0 && (
          <>
            <View
              style={{
                position: 'absolute',
                top: 32,
                height,
                width: 1,
                backgroundColor: c.muted,
                left: pad + dx * index,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: Math.max(0, Math.min(width - 94, pad + index * dx - 47)),
                backgroundColor: c.chip,
                padding: 6,
                borderRadius: 12,
                width: 94,
              }}
            >
              <T style={{ textAlign: 'center' }}>{minutes[index]} min</T>
            </View>
          </>
        )}
      </View>
    </GestureDetector>
  );
}
