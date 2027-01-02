import { rememberTitle } from './SharedTitle';
import { useLayout, Target } from './design';
import Feather from '@expo/vector-icons/Feather';
import { aliasesFor, detailedRegions, matchesMuscle } from './catalogDetails';
import { useTranslate } from './language';
import React, { useState } from 'react';
import { ScrollView, FlatList, Pressable, View } from 'react-native';
import Trainer, { hasTrainerAnimation } from './Trainer';
import { Button, Card, Field, Row, T, useColors } from './trainingUi';
import { exercises } from './trainingModel';
import type { Exercise, TrainingData } from './trainingModel';
export function Library({
  all,
  data,
  header,
  muscle,
  onChoose,
  choosing,
  onCustom,
}: {
  all: Exercise[];
  data: TrainingData;
  header: React.ReactNode;
  muscle?: string;
  onChoose: (e: Exercise) => void;
  choosing?: boolean;
  onCustom?: (e: Exercise) => void;
}) {
  const titles = React.useRef(new Map<string, View>());
  const { page } = useLayout();
  const [preview, showPreview] = useState('');
  const tr = useTranslate();
  const [q, search] = useState(''),
    [filter, setFilter] = useState(muscle ?? ''),
    [equipment, setEquipment] = useState(''),
    [level, setLevel] = useState(''),
    [only3d, set3d] = useState(false),
    [saved, setSaved] = useState(false),
    [filters, show] = useState(false),
    [create, creating] = useState(false),
    [compare, setCompare] = useState(false),
    [pair, setPair] = useState<Exercise[]>([]);
  const query = q.trim().toLowerCase();
  const visible = all.filter(
    (e) =>
      (!query ||
        [e.name, tr(e.name), ...aliasesFor(e)].some((name) =>
          name.toLowerCase().includes(query),
        )) &&
      (!filter || matchesMuscle(e, filter)) &&
      (!equipment ||
        (equipment === 'Bodyweight' ? !e.equipment.length : e.equipment.includes(equipment))) &&
      (!level || e.difficulty === level) &&
      (!only3d || hasTrainerAnimation(e.id)) &&
      (!saved || data.favorites.includes(e.id)),
  );
  const colors = useColors(),
    c = colors;
  const { compact } = useLayout();
  const tools = (
    <View style={{ gap: 8, padding: 12, backgroundColor: c.bg }}>
      {!compact && header}
      {!compact && <T kind="title">{choosing ? 'Choose an exercise' : 'Exercise library'}</T>}
      <Field value={q} onChangeText={search} placeholder="Search exercises" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Row>
          {compact && header}
          <Button title="Filters" active={filters} onPress={() => show(!filters)} />
          <Button title="3D" active={only3d} onPress={() => set3d(!only3d)} />
          <Button title="Favorites" active={saved} onPress={() => setSaved(!saved)} />
          {!choosing && (
            <Button
              title="Compare"
              active={compare}
              onPress={() => {
                setCompare(!compare);
                setPair([]);
                showPreview('');
              }}
            />
          )}
        </Row>
      </ScrollView>
    </View>
  );
  const filtersAndTitle = (
    <View style={{ gap: 14 }}>
      {compare && (
        <Card>
          <T kind="h">Compare two movements</T>
          {!pair.length && <T kind="dim">Choose two exercises below to compare them.</T>}
          {pair.map((e) => (
            <T key={e.id}>
              {e.name} · {e.pattern} · {e.muscle} · {e.difficulty} ·{' '}
              {e.equipment.map((v) => tr(v)).join(', ') || 'Bodyweight'}
            </T>
          ))}
          {!!pair.length && (
            <Row>
              {pair
                .filter((e) => hasTrainerAnimation(e.id))
                .map((e) => (
                  <Button
                    key={e.id}
                    active={preview === e.id}
                    icon="box"
                    title={e.name}
                    onPress={() => showPreview(preview === e.id ? '' : e.id)}
                  />
                ))}
            </Row>
          )}
          {pair.some((e) => e.id === preview) && <Trainer compact exercise={preview} />}
        </Card>
      )}
      {filters && (
        <Card>
          <T kind="h">Muscle group</T>
          <Row>
            {[
              '',
              ...Array.from(
                new Set([
                  'Back',
                  ...detailedRegions,
                  ...all.flatMap((e) => [e.muscle, ...e.secondary]),
                ]),
              ).sort(),
            ].map((k) => (
              <Button
                key={k}
                title={k || 'All'}
                active={k === filter}
                onPress={() => setFilter(k)}
              />
            ))}
          </Row>
          <T kind="h">Equipment</T>
          <Row>
            {['', 'Bodyweight', ...Array.from(new Set(all.flatMap((e) => e.equipment))).sort()].map(
              (k) => (
                <Button
                  key={k}
                  title={k || 'All'}
                  active={k === equipment}
                  onPress={() => setEquipment(k)}
                />
              ),
            )}
          </Row>
          <T kind="h">Experience</T>
          <Row>
            {['', 'Beginner', 'Intermediate', 'Advanced'].map((k) => (
              <Button key={k} title={k || 'All'} active={k === level} onPress={() => setLevel(k)} />
            ))}
          </Row>
        </Card>
      )}
      {onCustom && (
        <Button
          title={create ? 'Cancel custom exercise' : '+ Custom exercise'}
          onPress={() => creating(!create)}
        />
      )}
      {create && onCustom && (
        <CustomForm
          onSave={(e) => {
            onCustom(e);
            search(e.name);
            creating(false);
            setFilter('');
            setEquipment('');
            setLevel('');
            set3d(false);
            setSaved(false);
          }}
        />
      )}
      <T kind="dim">
        {visible.length} exercises{filter ? ' · ' + tr(filter) : ''}
      </T>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      {tools}
      <FlatList
        data={visible}
        keyExtractor={(e) => e.id}
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={page}
        ListEmptyComponent={
          <Card>
            <T kind="h">No matches</T>
            <T kind="dim">Try another exercise or clear your filters.</T>
            <Button
              title="Clear filters"
              icon="refresh-ccw"
              onPress={() => {
                search('');
                setFilter('');
                setEquipment('');
                setLevel('');
                set3d(false);
                setSaved(false);
              }}
            />
          </Card>
        }
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={filtersAndTitle}
        renderItem={({ item: e }) => (
          <Target
            accessibilityState={{ selected: pair.some((v) => v.id === e.id) }}
            accessibilityRole="button"
            key={e.id}
            onPressIn={() => {
              if (!compare && !choosing)
                rememberTitle(titles.current.get(e.id) ?? null, 'exercise-' + e.id);
            }}
            onPress={() =>
              compare
                ? setPair(
                    pair.some((v) => v.id === e.id)
                      ? pair.filter((v) => v.id !== e.id)
                      : [...pair.slice(-1), e],
                  )
                : onChoose(e)
            }
          >
            <View
              style={{
                flexDirection: 'row',
                gap: 12,
                alignItems: 'center',
                padding: 14,
                borderRadius: 18,
                backgroundColor: c.panel,
                borderWidth: 1,
                borderColor: pair.some((v) => v.id === e.id) ? c.signal : c.line,
              }}
            >
              <MuscleMark name={e.muscle} checked={pair.some((v) => v.id === e.id)} />
              <View style={{ flex: 1, gap: 3 }}>
                <T kind="label">
                  {e.muscle.toUpperCase()}
                  {hasTrainerAnimation(e.id) ? '  /  3D' : ''}
                </T>
                <View
                  collapsable={false}
                  ref={(v) => {
                    if (v) titles.current.set(e.id, v);
                    else titles.current.delete(e.id);
                  }}
                >
                  <T kind="h">{e.name}</T>
                </View>
                <T kind="dim">
                  {e.difficulty} · {e.equipment.map((v) => tr(v)).join(', ') || 'Bodyweight'}
                </T>
              </View>
              <Feather name="chevron-right" size={16} color={c.dim} />
            </View>
          </Target>
        )}
      />
    </View>
  );
}
function CustomForm({ onSave }: { onSave: (e: Exercise) => void }) {
  const [name, n] = useState(''),
    [muscle, m] = useState('Core'),
    [cue, c] = useState(''),
    [gear, g] = useState('');
  return (
    <Card>
      <T kind="h">New exercise</T>
      <Field placeholder="Exercise name" value={name} onChangeText={n} maxLength={80} />
      <Row>
        {Array.from(new Set(exercises.map((e) => e.muscle))).map((k) => (
          <Button title={k} active={muscle === k} onPress={() => m(k)} key={k} />
        ))}
      </Row>
      <Field placeholder="Equipment, separated by commas" value={gear} onChangeText={g} />
      <Field placeholder="Movement instructions" value={cue} onChangeText={c} multiline />
      <Button
        title="Save exercise"
        disabled={!name.trim() || !cue.trim()}
        onPress={() =>
          onSave({
            id: 'custom-' + Date.now(),
            name: name.trim(),
            muscle,
            secondary: [],
            equipment: gear
              .split(',')
              .map((v) => v.trim())
              .filter(Boolean),
            difficulty: 'Beginner',
            pattern: 'Custom',
            cue: cue.trim(),
            mistake: '',
            breathing: 'Keep breathing comfortably.',
            safety: 'Stop if you feel pain or dizziness.',
            unit: 'reps',
          })
        }
      />
    </Card>
  );
}

export function MuscleMark({ name, checked = false }: { name: string; checked?: boolean }) {
  const c = useColors();
  const region = /calf|calves/i.test(name)
    ? 'calves'
    : /glute|quad|hamstring|leg|adductor/i.test(name)
      ? 'legs'
      : /shoulder|trap/i.test(name)
        ? 'shoulders'
        : /bicep|tricep|arm/i.test(name)
          ? 'arms'
          : /core|ab|oblique/i.test(name)
            ? 'core'
            : 'chest';
  const mark = (x: number, y: number, w: number, h: number, part: string, rotate = 0) => (
    <View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 6,
        backgroundColor: region === part ? c.signal : c.chart,
        transform: [{ rotate: rotate + 'deg' }],
      }}
    />
  );
  return (
    <View style={{ width: 46, height: 58, backgroundColor: c.bg, borderRadius: 12 }}>
      {mark(19, 3, 8, 9, 'head')}
      {mark(17, 21, 12, 10, 'core')}
      {[0, 1].map((i) => (
        <React.Fragment key={i}>
          {mark(14 + 9 * i, 13, 9, 9, 'chest')}
          {mark(9 + 21 * i, 12, 7, 8, 'shoulders')}
          {mark(7 + 27 * i, 19, 5, 16, 'arms', i ? -16 : 16)}
          {mark(15 + 9 * i, 30, 7, 14, 'legs')}
          {mark(15 + 10 * i, 44, 5, 11, 'calves')}
        </React.Fragment>
      ))}
      {checked && <Feather name="check" color={c.signal} size={22} />}
    </View>
  );
}
