import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Body, Button, Card, Choices, Field, Label, usePalette } from './ui';
import { dateKey, exercises, initialTraining, todayState, weekdays } from './trainingModel';
import type { Journal } from './storage';
import type { Screen } from './Home';

export default function Coach({
  journal,
  save,
  go,
}: {
  journal: Journal;
  save: (next: Journal) => void;
  go: (screen: Screen) => void;
}) {
  const { profile, training } = journal;
  const colors = usePalette();
  const [details, toggle] = useState(false);
  const [food, showFood] = useState(false);
  const [kg, weight] = useState('');
  const [age, chooseAge] = useState('');
  const level = profile.experience === 'Experienced' ? 'Advanced' : profile.experience;
  const first = level === 'Beginner';
  const next = first ? 'Intermediate' : level === 'Intermediate' ? 'Advanced' : undefined;
  const now = Date.now();
  const since = profile.levelSince ?? 0;
  const days = training.history.filter(
    (s) =>
      s.ended &&
      s.started >= since &&
      s.ended <= now &&
      s.items.some((item) => item.records.length > 0),
  );
  const dates = new Set(days.map((s) => dateKey(new Date(s.ended!))));
  const start = Math.min(now, ...days.map((s) => s.started));
  const weeks = Math.floor((now - start) / 604800000);
  const requiredWeeks = first ? 12 : 36;
  const requiredDays = first ? 24 : 72;
  const progress = Math.min(1, weeks / requiredWeeks, dates.size / requiredDays);
  const routine = todayState(training).workout;
  const all = [...exercises, ...training.custom];
  const done = dates.has(dateKey()) && !training.active;
  const recovery = !routine.items.length || done;
  const minutes = profile.duration;
  const active = training.active;
  const current = routine.items[active?.current ?? 0];
  const move = all.find((e) => e.id === current?.exerciseId);
  const options =
    profile.ageRange === '13–17'
      ? ['13', '14–17']
      : profile.ageRange === '18–39'
        ? ['18', '19–39']
        : [profile.ageRange];
  const rate = age === '13' ? 0.95 : ['14–17', '18'].includes(age) ? 0.85 : 0.8;
  const value = Number(kg.replace(',', '.'));
  const limitations = Boolean(
    profile.limitations.trim() && !/^(none|no|n\/a)$/i.test(profile.limitations.trim()),
  );
  function review(promote: boolean) {
    const updated =
      promote && next ? { ...profile, experience: next, levelSince: Date.now() } : profile;
    const week = initialTraining(updated).week;
    const preview = week
      .map((r, i) => (r.items.length ? weekdays[i] + ' · ' + r.name : ''))
      .filter(Boolean);
    if (!preview.length) {
      Alert.alert(
        'Review your profile',
        'Choose training days and review any movement limitations with a qualified professional before building a new plan.',
      );
      return;
    }
    Alert.alert(
      promote ? 'Ready for ' + next + '?' : 'Use this weekly plan?',
      (promote
        ? 'Only move up when your technique is consistent and you recover comfortably. Review this with your coach first.\n\n'
        : '') +
        preview.join('\n') +
        '\n\nThis replaces the weekly schedule. Saved workouts, date changes and history stay available.',
      [
        { text: 'Keep current plan', style: 'cancel' },
        {
          text: promote ? 'Move up' : 'Use plan',
          onPress: () => save({ ...journal, profile: updated, training: { ...training, week } }),
        },
      ],
    );
  }
  return (
    <>
      <Card>
        <Label>{level.toUpperCase()} · DAILY PLAN</Label>
        {recovery && (
          <Body>
            {done
              ? 'Session logged. Take time to recover.'
              : 'Rest day · Check in on sleep and soreness.'}
          </Body>
        )}
        {!recovery &&
          routine.items.map((item, i) => {
            const e = all.find((x) => x.id === item.exerciseId);
            return (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ flex: 1, color: colors.ink, fontWeight: '600' }}>
                  {i + 1}. {e?.name ?? item.exerciseId}
                </Text>
                <Text style={{ color: colors.muted }}>
                  {item.sets} × {item.reps}
                  {e?.unit === 'sec' ? ' sec' : ' reps'}
                </Text>
              </View>
            );
          })}
        <Button
          title={details ? 'Hide training path' : 'My training path'}
          onPress={() => toggle(!details)}
        />
        {details && (
          <>
            <Body>
              {next
                ? 'Review for ' +
                  next +
                  ' after at least ' +
                  requiredWeeks +
                  ' weeks and ' +
                  requiredDays +
                  ' separate practice days.'
                : 'Maintain consistent technique and review your training with a coach.'}
            </Body>
            <Body>
              {weeks} weeks since your first recorded session at this level · {dates.size} practice
              days
            </Body>
            {next && (
              <View
                style={{
                  height: 7,
                  borderRadius: 5,
                  backgroundColor: colors.line,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: 7,
                    width: (progress * 100 + '%') as `${number}%`,
                    backgroundColor: colors.accent,
                  }}
                />
              </View>
            )}
            {next && progress === 1 && (
              <Button
                title={'Review ' + next + ' plan'}
                disabled={!!active || limitations}
                onPress={() => review(true)}
              />
            )}
            <Body>
              Take as much time as you need. Your level changes only when you choose it. Finish an
              active workout before changing plans.
            </Body>
            <Button
              title="Preview a fresh weekly plan"
              disabled={!!active}
              onPress={() => review(false)}
            />
            <Button title="Ask about my training" onPress={() => go('assistant')} />
          </>
        )}
      </Card>
      <Card>
        {food && (
          <>
            <Body>
              {profile.diet === 'Vegan'
                ? 'Try tofu, beans or lentils with grains and vegetables.'
                : 'Try dal with rice, vegetables and a side of curd or tofu.'}{' '}
              Eat regularly and include foods you enjoy.
            </Body>
          </>
        )}
        <Button
          title={food ? 'Hide protein guide' : 'Protein guide'}
          onPress={() => showFood(!food)}
        />
        {food && (
          <>
            <Body>
              Optional daily reference for healthy people. Training and growth can change individual
              needs. Your weight here stays on this screen.
            </Body>
            {options.length > 1 && (
              <Choices options={options} selected={[age]} toggle={chooseAge} />
            )}
            <Field
              placeholder="Current weight in kg (optional)"
              keyboardType="decimal-pad"
              value={kg}
              onChangeText={weight}
              maxLength={6}
            />
            {kg !== '' && (options.length === 1 || age !== '') && (
              <Body>
                {value > 0 && value < 500 && /^\d+([.,]\d+)?$/.test(kg)
                  ? 'General daily reference · about ' +
                    Math.round(rate * value) +
                    ' g protein from all foods. This is a baseline, not a limit.'
                  : 'Enter a valid weight in kilograms.'}
              </Body>
            )}
            <Body>
              Whey is optional. Most teens can meet their needs through meals. Ask a parent and a
              registered dietitian before using supplements. A partial food log cannot determine a
              whey dose.
            </Body>
            <Button title="Open food diary" onPress={() => go('nutrition')} />
          </>
        )}
      </Card>
    </>
  );
}
