import React, { useRef, useState, useEffect } from 'react';
import { Animated, ImageBackground, Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import Coach from './Coach';
import StepCounter from './StepCounter';
import type { Journal } from './storage';
import { todayPlan, dateKey, offsetDate, exercises } from './trainingModel';
import { getWellnessSummary } from './Wellness';
import { Page, Title, Label, Body, Card, Button, usePalette } from './ui';
export type Screen =
  | 'home'
  | 'workouts'
  | 'explore'
  | 'nutrition'
  | 'profile'
  | 'assistant'
  | 'analytics'
  | 'session'
  | 'recovery'
  | 'reminders'
  | 'form'
  | 'achievements'
  | 'updates';
export const copy = {
  English: [
    'Home',
    'Workouts',
    '3D Explore',
    'Nutrition',
    'Profile',
    'Your dashboard',
    'Today’s session',
    'Start workout',
    'Recovery',
    'Your week',
    'Training',
    'Food diary',
    'View plan',
    'Resume workout',
  ],
  हिन्दी: [
    'होम',
    'वर्कआउट',
    '3D एक्सप्लोर',
    'पोषण',
    'प्रोफ़ाइल',
    'आपका डैशबोर्ड',
    'आज का सत्र',
    'वर्कआउट शुरू करें',
    'रिकवरी',
    'आपका सप्ताह',
    'प्रशिक्षण',
    'भोजन डायरी',
    'योजना देखें',
    'वर्कआउट जारी रखें',
  ],
  తెలుగు: [
    'హోమ్',
    'వ్యాయామాలు',
    '3D వీక్షణ',
    'పోషణ',
    'ప్రొఫైల్',
    'మీ డాష్‌బోర్డ్',
    'ఈరోజు సెషన్',
    'వ్యాయామం ప్రారంభించండి',
    'విశ్రాంతి',
    'మీ వారం',
    'శిక్షణ',
    'ఆహార డైరీ',
    'ప్రణాళిక చూడండి',
    'కొనసాగించండి',
  ],
};
export function Home({
  saveCoach,
  j,
  go,
  quick,
}: {
  saveCoach: (journal: Journal) => void;
  j: Journal;
  go: (s: Screen) => void;
  quick: () => void;
}) {
  const c = usePalette(),
    t = copy[j.language],
    day = new Date(),
    r = todayPlan(j.training),
    w = getWellnessSummary(j.wellness);
  const [selected, setSelected] = useState(0);
  const selectedDay = offsetDate(selected);
  const planned = todayPlan(j.training, selectedDay);
  const done = j.training.history.filter(
    (s) => s.ended && dateKey(new Date(s.ended)) === dateKey(day),
  );
  const all = [...exercises, ...j.training.custom],
    active = j.training.active;
  const plannedSets = (active?.items ?? r.items).reduce(
    (n, i) => n + i.sets,
    0,
  );
  const recordedSets = active
    ? active.items.reduce((n, i) => n + i.records.length, 0)
    : done
        .filter((s) => s.name === r.name)
        .reduce(
          (n, s) =>
            n + s.items.reduce((count, i) => count + i.records.length, 0),
          0,
        );
  const progress = plannedSets
    ? Math.min(100, Math.round((100 * recordedSets) / plannedSets))
    : 0;
  const recent = j.training.history.slice(0, 2);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, [anim]);
  const name = j.profile.name.split(' ')[0];
  return (
    <Page>
      <Animated.View style={{ opacity: anim, gap: 4 }}>
        <Label>
          {day
            .toLocaleDateString(
              j.language === 'हिन्दी'
                ? 'hi-IN'
                : j.language === 'తెలుగు'
                  ? 'te-IN'
                  : 'en-US',
              { weekday: 'long', month: 'long', day: 'numeric' },
            )
            .toLocaleUpperCase()}
        </Label>
        <Title>
          {j.language === 'English'
            ? 'Hey, ' + name + '.'
            : j.language === 'हिन्दी'
              ? 'नमस्ते, ' + name
              : 'నమస్కారం, ' + name}
        </Title>
      </Animated.View>
      <ImageBackground
        source={require('../assets/equipment.jpg')}
        imageStyle={{ borderRadius: 22 }}
        style={{
          overflow: 'hidden',
          borderRadius: 22,
          backgroundColor: '#273122',
        }}
      >
        <LinearGradient
          colors={['rgba(16,23,13,.10)', 'rgba(14,20,12,.45)', '#10160E']}
          style={{
            minHeight: 238,
            padding: 20,
            justifyContent: 'space-between',
            gap: 45,
          }}
        >
          <View
            style={{
              alignSelf: 'flex-start',
              backgroundColor: '#CAFA65',
              paddingVertical: 5,
              paddingHorizontal: 10,
              borderRadius: 7,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: '900',
                letterSpacing: 1.2,
                color: '#1A2510',
              }}
            >
              {t[6].toUpperCase()}
            </Text>
          </View>
          <View style={{ gap: 9 }}>
            <Text
              style={{
                fontSize: 30,
                letterSpacing: -1,
                fontWeight: '900',
                color: 'white',
              }}
            >
              {active?.name ?? r.name}
            </Text>
            <Text style={{ color: '#D6E1D0', fontWeight: '600' }}>
              {(active?.items ?? r.items).length
                ? (active?.items ?? r.items).length +
                  ' exercises  ·  ' +
                  [
                    ...new Set(
                      (active?.items ?? r.items).map(
                        (i) => all.find((e) => e.id === i.exerciseId)?.muscle,
                      ),
                    ),
                  ]
                    .filter(Boolean)
                    .join(' / ')
                : 'Sleep, easy movement and a check-in'}
            </Text>
            <View style={{ alignSelf: 'flex-start' }}>
              <Button
                title={active ? t[13] : r.items.length ? t[7] : t[8]}
                icon={active || r.items.length ? 'play' : 'sun'}
                onPress={quick}
              />
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
      <Coach journal={j} save={saveCoach} go={go} />
      <StepCounter />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ fontSize: 21, fontWeight: '800', color: c.ink }}>
          {t[9]}
        </Text>
        <Pressable onPress={() => go('workouts')}>
          <Text style={{ color: c.muted, fontWeight: '700' }}>{t[12]} ↗</Text>
        </Pressable>
      </View>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {Array.from({ length: 7 }, (_, i) => {
            const offset = i - ((day.getDay() + 6) % 7);
            const d = offsetDate(offset),
              on = offset === selected;
            const filled = j.training.history.some(
              (s) => s.ended && dateKey(new Date(s.ended)) === dateKey(d),
            );
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={d.toDateString()}
                key={i}
                onPress={() => setSelected(offset)}
                style={{
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: on ? c.accent : 'transparent',
                  borderRadius: 12,
                  flex: 1,
                  paddingVertical: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: on ? c.accentInk : c.muted,
                  }}
                >
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()]}
                </Text>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '800',
                    color: on ? c.accentInk : c.ink,
                  }}
                >
                  {d.getDate()}
                </Text>
                <View
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: 3,
                    backgroundColor: filled
                      ? '#749D41'
                      : todayPlan(j.training, d).items.length
                        ? c.muted
                        : 'transparent',
                  }}
                />
              </Pressable>
            );
          })}
        </View>
        <Body>
          {planned.name} ·{' '}
          {planned.items.length
            ? planned.items.length + ' exercises'
            : 'Recovery day'}
        </Body>
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(
          [
            {
              icon: 'coffee',
              title: t[11],
              value: w.mealCount + ' meals',
              to: 'nutrition',
            },
            {
              icon: 'moon',
              title: t[8],
              value: w.sleep ? w.sleep + ' h sleep' : 'Check in',
              to: 'recovery',
            },
          ] as const
        ).map((item) => (
          <Pressable
            key={item.to}
            onPress={() => go(item.to)}
            style={{
              flex: 1,
              backgroundColor: c.surface,
              borderRadius: 16,
              padding: 17,
              gap: 7,
            }}
          >
            <Feather name={item.icon} size={20} color={c.muted} />
            <Text style={{ color: c.muted, fontSize: 12 }}>{item.title}</Text>
            <Text style={{ fontWeight: '800', fontSize: 18, color: c.ink }}>
              {item.value}
            </Text>
          </Pressable>
        ))}
      </View>
      <Card>
        <Label>TODAY’S LOG</Label>
        <Body>
          {done.length} sessions completed ·{' '}
          {w.protein === undefined
            ? 'Protein estimate incomplete'
            : Math.round(w.protein) + ' g estimated protein'}{' '}
          · {w.water} mL water logged
        </Body>
        {r.items.slice(0, 3).map((p, i) => (
          <Text key={i} style={{ color: c.ink }}>
            {i + 1}. {all.find((e) => e.id === p.exerciseId)?.name} · {p.sets}{' '}
            sets
          </Text>
        ))}
      </Card>
      {plannedSets > 0 && (
        <Card>
          <Label>SESSION PROGRESS</Label>
          <Text style={{ color: c.ink, fontSize: 25, fontWeight: '800' }}>
            {progress}%
          </Text>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: progress }}
            style={{ height: 7, backgroundColor: c.line, borderRadius: 4 }}
          >
            <View
              style={{
                height: 7,
                width: (progress + '%') as `${number}%`,
                backgroundColor: c.accent,
                borderRadius: 4,
              }}
            />
          </View>
          <Body>
            {recordedSets} sets logged / {plannedSets} planned
          </Body>
        </Card>
      )}
      {recent.length > 0 && (
        <Card>
          <Label>RECENT ACTIVITY</Label>
          {recent.map((s) => (
            <Pressable key={s.id} onPress={() => go('analytics')}>
              <Text style={{ color: c.ink, fontWeight: '700' }}>{s.name}</Text>
              <Body>
                {new Date(s.started).toLocaleDateString()} ·{' '}
                {Math.round(s.elapsedMs / 60000)} min
              </Body>
            </Pressable>
          ))}
        </Card>
      )}
      <Button
        secondary
        title="Ask your fitness assistant"
        icon="message-circle"
        onPress={() => go('assistant')}
      />
      <Button
        secondary
        title="Activity history & insights"
        icon="activity"
        onPress={() => go('analytics')}
      />
      <Button
        secondary
        title="Achievements"
        icon="award"
        onPress={() => go('achievements')}
      />
    </Page>
  );
}

