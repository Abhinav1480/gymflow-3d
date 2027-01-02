import { SharedTitle } from './SharedTitle';
import { Segments } from './Shared';
import { IconKey, Target } from './design';
import { useTrainingPalette } from './trainingUi';
import { useTranslate, useLocale } from './language';
import React, { useState } from 'react';
import { Alert, Share, View, Text, Pressable } from 'react-native';
import Trainer, { hasTrainerAnimation } from './Trainer';
import { Button, Card, Field, Page, Row, T, ThemeContext, useColors } from './trainingUi';
import {
  alternatives,
  dateKey,
  exercises,
  offsetDate,
  prescription,
  presetRoutines,
  restDay,
  startSession,
  todayPlan,
  todayState,
  weekdays,
} from './trainingModel';
import type { Exercise, TrainingData, TrainingProfile, Routine } from './trainingModel';
import { Library } from './ExerciseLibrary';
import { Live, Insights, Coach } from './trainingSessions';

export type TrainingProps = {
  openSession?: () => void;
  explore?: () => void;
  exitSession?: () => void;
  initialOffset?: number;
  data: TrainingData;
  onChange: (data: TrainingData) => void;
  view?: 'workouts' | 'assistant' | 'analytics' | 'session';
  profile?: TrainingProfile;
  muscle?: string;
  onDemo?: (id: string) => void;
  light?: boolean;
  notifications?: import('./wellness/model').Preferences;
  protein?: number;
};
type Picker = { type: 'add' | 'replace'; index?: number };
export default function Training(props: TrainingProps) {
  return (
    <ThemeContext.Provider value={Boolean(props.light)}>
      <Workspace key={(props.view ?? 'workouts') + (props.muscle ?? '')} {...props} />
    </ThemeContext.Provider>
  );
}
function Workspace({
  explore,
  openSession,
  exitSession,
  initialOffset = 0,
  data,
  onChange,
  view,
  profile = {},
  muscle,
  onDemo,
  protein,
  notifications,
}: TrainingProps) {
  const tr = useTranslate(),
    locale = useLocale();
  const [section, tab] = useState<'plan' | 'library' | 'session'>(
    view === 'session' ? 'session' : muscle ? 'library' : 'plan',
  );
  const live = () => (openSession ? openSession() : tab('session'));
  const [offset, setOffset] = useState(initialOffset),
    [weekly, setWeekly] = useState<boolean>(!initialOffset && !data.exceptions[dateKey()]),
    [edit, setEdit] = useState<number | null>(null);
  const [pick, setPick] = useState<Picker | null>(null),
    [detail, setDetail] = useState<Exercise | null>(null),
    [templates, showTemplates] = useState(false);
  const [move, setMove] = useState(false),
    [dragging, setDragging] = useState(false);
  const [rename, setRename] = useState(false),
    [title, setTitle] = useState('');
  const all = [...exercises, ...data.custom],
    lookup = (id: string) => all.find((e) => e.id === id)!;
  const date = offsetDate(offset),
    day = date.getDay(),
    key = dateKey(date);
  const today = todayState(data);
  const routine = weekly ? data.week[day] : todayPlan(data, date);
  function save(r: Routine) {
    onChange(
      weekly
        ? { ...data, week: data.week.map((w, i) => (day === i ? r : w)) }
        : { ...data, exceptions: { ...data.exceptions, [key]: r } },
    );
  }
  function reorder(from: number, to: number) {
    if (to < 0 || to >= routine.items.length || to === from) return;
    const items = routine.items.slice();
    items.splice(to, 0, items.splice(from, 1)[0]);
    save({ ...routine, items });
    setEdit(null);
  }
  function choose(e: Exercise) {
    if (!pick) return;
    const items = routine.items.slice();
    if (pick.type === 'replace' && pick.index !== undefined) items[pick.index] = prescription(e.id);
    else items.push(prescription(e.id));
    save({
      name: routine.items.length ? routine.name : 'Custom workout',
      items,
    });
    setPick(null);
    setEdit(null);
  }
  const palette = useTrainingPalette();
  const nav = (
    <Row>
      <Button
        title="Planner"
        icon="calendar"
        active={section === 'plan' && !detail}
        onPress={() => {
          tab('plan');
          setDetail(null);
          setPick(null);
        }}
      />
      <Button
        title="Library"
        icon="grid"
        active={section === 'library' && !detail}
        onPress={() => {
          tab('library');
          setDetail(null);
          setPick(null);
        }}
      />
      {explore && <Button title="3D" icon="box" onPress={explore} />}
      {!openSession && data.active && (
        <Button
          title="Live session"
          icon="play"
          active={section === 'session'}
          onPress={() => {
            setDetail(null);
            tab('session');
          }}
        />
      )}
    </Row>
  );
  if (view === 'analytics') return <Insights data={data} />;
  if (view === 'assistant') return <Coach data={data} profile={profile} protein={protein} />;
  if (section === 'session' && data.active)
    return (
      <Live
        data={data}
        onChange={onChange}
        profile={profile}
        notifications={notifications}
        onExit={exitSession ?? (() => tab('plan'))}
      />
    );
  if (detail)
    return (
      <Page>
        {nav}
        <View style={{ alignSelf: 'flex-start' }}>
          <Button title="Library" icon="arrow-left" onPress={() => setDetail(null)} />
        </View>
        <T kind="label">{detail.muscle.toUpperCase()}</T>
        <SharedTitle id={'exercise-' + detail.id}>
          <T kind="title">{detail.name}</T>
        </SharedTitle>
        <T kind="dim">
          {detail.difficulty} · {detail.equipment.map((v) => tr(v)).join(' + ') || 'Bodyweight'}
        </T>
        {hasTrainerAnimation(detail.id) &&
          (onDemo ? (
            <Button title="Explore in 3D" active onPress={() => onDemo(detail.id)} />
          ) : (
            <Trainer exercise={detail.id} compact />
          ))}
        <Card>
          <T kind="h">Movement</T>
          <T>{detail.cue}</T>
          <T>{detail.breathing}</T>
          <T kind="dim">
            {detail.mistake} {detail.safety}
          </T>
        </Card>
        <Card>
          <T kind="h">Working muscles</T>
          <T>{[detail.muscle, ...detail.secondary].map((v) => tr(v)).join(' · ')}</T>
        </Card>
        <Row>
          <Button
            active={data.favorites.includes(detail.id)}
            title={data.favorites.includes(detail.id) ? '★ Saved' : '☆ Save exercise'}
            onPress={() =>
              onChange({
                ...data,
                favorites: data.favorites.includes(detail.id)
                  ? data.favorites.filter((i) => i !== detail.id)
                  : [...data.favorites, detail.id],
              })
            }
          />
          <Button
            title={tr('Add to planner') + ' · ' + tr(weekdays[day])}
            onPress={() => {
              save({
                name: routine.items.length ? routine.name : 'Custom workout',
                items: [...routine.items, prescription(detail.id)],
              });
              setDetail(null);
              tab('plan');
            }}
          />
        </Row>
        <T kind="h">Related exercises</T>
        {alternatives(detail, all, profile)
          .slice(0, 4)
          .map((e) => (
            <Button key={e.id} title={e.name} onPress={() => setDetail(e)} />
          ))}
      </Page>
    );
  if (pick || section === 'library')
    return (
      <Library
        all={all}
        data={data}
        header={pick ? <Button title="‹ Back to planner" onPress={() => setPick(null)} /> : nav}
        muscle={
          pick?.type === 'replace' ? lookup(routine.items[pick.index!].exerciseId)?.muscle : muscle
        }
        onChoose={pick ? choose : setDetail}
        choosing={Boolean(pick)}
        onCustom={(e) => {
          onChange({ ...data, custom: [...data.custom, e] });
        }}
      />
    );
  function shift(delta: number) {
    setOffset(offset + delta);
    setEdit(null);
    showTemplates(false);
    setRename(false);
    setMove(false);
  }
  return (
    <Page scrollEnabled={!dragging}>
      {nav}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T kind="title">Your week</T>
        {offset !== 0 && <Button title="Today" onPress={() => shift(-offset)} />}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <IconKey c={palette} label="Previous week" name="chevron-left" onPress={() => shift(-7)} />
        <T style={{ fontWeight: '700', textAlign: 'center' }}>
          {date.toLocaleDateString(locale, {
            month: 'long',
            year: 'numeric',
          })}
        </T>
        <IconKey c={palette} label="Next week" name="chevron-right" onPress={() => shift(7)} />
      </View>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {weekdays.map((_, i) => {
          const d = offsetDate(i - ((day + 6) % 7), date);
          return (
            <DateCell
              key={i}
              d={d}
              active={dateKey(d) === key}
              onPress={() => shift(i - ((day + 6) % 7))}
            />
          );
        })}
      </View>
      <Segments
        labels={['Weekly template', 'This date']}
        index={weekly ? 0 : 1}
        choose={(i) => {
          setWeekly(i === 0);
          setEdit(null);
        }}
      />
      {offset === 0 && today.active && (
        <Card>
          <T kind="label">IN PROGRESS</T>
          <T kind="h">{today.workout.name}</T>
          <Button primary title="Resume session" onPress={live} />
        </Card>
      )}
      {weekly && data.exceptions[key] && (
        <T kind="dim">This date has a separate plan. Choose “This date” to see it.</T>
      )}
      <Card>
        <T kind="label">{date.toLocaleDateString(locale, { weekday: 'long' }).toUpperCase()}</T>
        <T kind="h" style={{ fontSize: 24 }}>
          {offset === 0 && today.active ? 'Scheduled · ' : ''}
          {routine.name}
        </T>
        <T kind="dim">
          {routine.items.length
            ? routine.items.length +
              ' ' +
              tr('exercises') +
              ' · ' +
              routine.items.reduce((sum, i) => sum + i.sets, 0) +
              ' ' +
              tr('Planned sets')
            : 'Keep this day open for recovery or build a routine.'}
        </T>
        <Row>
          {!(offset === 0 && today.active) && (routine.items.length > 0 || data.active) && (
            <Button
              primary
              icon="play"
              title={data.active ? 'Resume session' : 'Start session'}
              onPress={() => {
                if (!data.active) onChange({ ...data, active: startSession(routine) });
                live();
              }}
            />
          )}
          <Button
            title="Rename"
            icon="edit-3"
            onPress={() => {
              setTitle(routine.name);
              setRename(!rename);
            }}
          />
        </Row>
        {rename && (
          <>
            <Field
              placeholder="Workout name"
              value={title}
              onChangeText={setTitle}
              maxLength={80}
            />
            <Button
              title="Save name"
              disabled={!title.trim()}
              onPress={() => {
                save({ ...routine, name: title.trim() });
                setRename(false);
              }}
            />
          </>
        )}
      </Card>
      {routine.items.map((p, i) => {
        const e = lookup(p.exerciseId);
        if (!e) return null;
        return (
          <View key={i + '-' + p.exerciseId}>
            <MovementRow
              index={i}
              name={e.name}
              summary={p.sets + ' ' + tr('Sets') + ' × ' + p.reps + ' ' + tr(e.unit)}
              onOpen={() => setEdit(edit === i ? null : i)}
              onMove={(to) => reorder(i, to)}
              onDrag={setDragging}
              dragging={dragging}
            />
            {edit === i && (
              <Card>
                <Editor
                  key={i + p.exerciseId}
                  sets={p.sets}
                  reps={p.reps}
                  unit={e.unit}
                  onSave={(sets, reps) => {
                    save({
                      ...routine,
                      items: routine.items.map((v, j) => (i === j ? { ...v, sets, reps } : v)),
                    });
                    setEdit(null);
                  }}
                />
                <Row>
                  <Button title="↑ Earlier" disabled={i === 0} onPress={() => reorder(i, i - 1)} />
                  <Button
                    title="↓ Later"
                    disabled={i === routine.items.length - 1}
                    onPress={() => reorder(i, i + 1)}
                  />
                  <Button title="Replace" onPress={() => setPick({ type: 'replace', index: i })} />
                  <Button
                    title="Remove"
                    onPress={() => {
                      save({
                        ...routine,
                        items: routine.items.filter((_, j) => j !== i),
                      });
                      setEdit(null);
                    }}
                  />
                </Row>
              </Card>
            )}
          </View>
        );
      })}
      <Row>
        <Button
          primary={!routine.items.length}
          icon="plus"
          title="Add exercise"
          onPress={() => setPick({ type: 'add' })}
        />
        <Button title="Templates" onPress={() => showTemplates(!templates)} />
        <Button title="Move or copy" onPress={() => setMove(!move)} />
      </Row>
      {move && (
        <Card>
          <T kind="h">Send routine to another day</T>
          <T kind="dim">Choose a day in this calendar week.</T>
          <Row>
            {weekdays.map((w, j) => (
              <Button
                title={w}
                key={w}
                disabled={day === j}
                onPress={() => {
                  const dest = offsetDate(((j + 6) % 7) - ((day + 6) % 7), date);
                  const apply = (moving: boolean) => {
                    if (weekly)
                      onChange({
                        ...data,
                        week: data.week.map((r, k) =>
                          k === j ? routine : moving && k === day ? restDay() : r,
                        ),
                      });
                    else
                      onChange({
                        ...data,
                        exceptions: {
                          ...data.exceptions,
                          ...(moving ? { [key]: restDay() } : {}),
                          [dateKey(dest)]: routine,
                        },
                      });
                    setMove(false);
                  };
                  Alert.alert(tr('Replace this plan?') + ' · ' + tr(w), tr(routine.name), [
                    { text: tr('Cancel'), style: 'cancel' },
                    { text: tr('Copy'), onPress: () => apply(false) },
                    { text: tr('Move'), onPress: () => apply(true) },
                  ]);
                }}
              />
            ))}
          </Row>
        </Card>
      )}
      {templates && (
        <Card>
          <T kind="h">Workout templates</T>
          <Row>
            <Button
              title="Save current"
              disabled={!routine.items.length}
              onPress={() => {
                onChange({ ...data, templates: [...data.templates, routine] });
                showTemplates(false);
              }}
            />
            <Button
              title="Share routine"
              onPress={() =>
                void Share.share({
                  message: [
                    routine.name,
                    ...routine.items.map(
                      (i) =>
                        lookup(i.exerciseId).name +
                        ' · ' +
                        i.sets +
                        ' × ' +
                        i.reps +
                        ' ' +
                        lookup(i.exerciseId).unit,
                    ),
                  ].join('\n'),
                })
              }
            />
          </Row>
          {[restDay(), ...data.templates, ...presetRoutines].map((r, i) => (
            <Button
              key={i}
              title={r.name}
              onPress={() => {
                const apply = () => {
                  save(r);
                  showTemplates(false);
                  setEdit(null);
                };
                if (routine.items.length)
                  Alert.alert(tr('Replace this plan?'), tr(r.name), [
                    { text: tr('Cancel') },
                    { text: tr('Replace'), onPress: apply },
                  ]);
                else apply();
              }}
            />
          ))}
        </Card>
      )}
    </Page>
  );
}
function DateCell({ d, active, onPress }: { d: Date; active: boolean; onPress: () => void }) {
  const c = useColors(),
    locale = useLocale();
  return (
    <Target
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={d.toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })}
      accessibilityState={{ selected: active }}
      style={{
        flex: 1,
        alignItems: 'center',
        borderRadius: 12,
        paddingVertical: 10,
        backgroundColor: active ? c.signal : c.panel,
      }}
    >
      <Text style={{ color: active ? c.bg : c.dim, fontSize: 11 }}>
        {d.toLocaleDateString(locale, { weekday: 'narrow' })}
      </Text>
      <Text style={{ color: active ? c.bg : c.text, fontWeight: '700' }}>{d.getDate()}</Text>
    </Target>
  );
}
function MovementRow({
  index,
  name,
  summary,
  onMove,
  onOpen,
  onDrag,
  dragging,
}: {
  index: number;
  name: string;
  summary: string;
  onMove: (i: number) => void;
  onOpen: () => void;
  onDrag: (v: boolean) => void;
  dragging: boolean;
}) {
  const tr = useTranslate();
  const c = useColors(),
    origin = React.useRef(0);
  return (
    <View
      style={{
        minHeight: 68,
        paddingVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderColor: c.line,
      }}
    >
      <Pressable onPress={onOpen} accessibilityRole="button" style={{ flex: 1 }}>
        <T style={{ fontWeight: '700' }}>{name}</T>
        <T kind="dim">{summary}</T>
      </Pressable>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityActions={[
          { name: 'increment', label: 'Move down' },
          { name: 'decrement', label: 'Move up' },
        ]}
        onAccessibilityAction={(e) =>
          onMove(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))
        }
        accessibilityLabel={tr('Drag to reorder')}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          origin.current = e.nativeEvent.pageY;
          onDrag(true);
        }}
        onResponderRelease={(e) => {
          onMove(index + Math.round((e.nativeEvent.pageY - origin.current) / 82));
          onDrag(false);
        }}
        onResponderTerminate={() => onDrag(false)}
        style={{ padding: 12 }}
      >
        <T kind={dragging ? 'label' : 'dim'}>☰</T>
      </View>
    </View>
  );
}
function Editor({
  sets,
  reps,
  unit,
  onSave,
}: {
  sets: number;
  reps: number;
  unit: string;
  onSave: (s: number, r: number) => void;
}) {
  const [s, ss] = useState(String(sets)),
    [r, sr] = useState(String(reps));
  return (
    <>
      <T kind="dim">
        {'Sets'} / {unit === 'sec' ? 'seconds' : 'repetitions'}
      </T>
      <Row>
        <Field
          value={s}
          onChangeText={ss}
          keyboardType="number-pad"
          accessibilityLabel="Planned sets"
          style={{ minWidth: 64 }}
        />
        <Field
          value={r}
          onChangeText={sr}
          keyboardType="number-pad"
          accessibilityLabel="Planned amount"
          style={{ minWidth: 64 }}
        />
        <Button
          title="Apply"
          disabled={
            !/^\d+$/.test(s) || +s < 1 || +s > 20 || !/^\d+$/.test(r) || +r < 1 || +r > 3600
          }
          onPress={() => onSave(+s, +r)}
        />
      </Row>
    </>
  );
}
