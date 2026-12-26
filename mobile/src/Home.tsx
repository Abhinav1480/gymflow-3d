import { useLayout, Target, Progress, dark, typography } from './design';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { ImageBackground, Text, View } from 'react-native';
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
  | 'steps'
  | 'workouts'
  | 'explore'
  | 'photo'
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
  go: (s: Screen, offset?: number) => void;
  quick: () => void;
}) {
  const { wide, small } = useLayout();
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
  const plannedSets = (active?.items ?? r.items).reduce((n, i) => n + i.sets, 0);
  const recordedSets = active
    ? active.items.reduce((n, i) => n + i.records.length, 0)
    : done
        .filter((s) => s.name === r.name)
        .reduce((n, s) => n + s.items.reduce((count, i) => count + i.records.length, 0), 0);
  const workout = selected ? planned : (active ?? r);
  const controls = [
    ['video', 'Motion tracker', 'form'],
    ['box', '3D muscles', 'explore'],
    ['camera', 'Scan meal', 'photo'],
    ['message-circle', 'Ask coach', 'assistant'],
    ['bar-chart-2', 'Progress', 'analytics'],
    ['moon', 'Recovery', 'recovery'],
  ] as const;
  return (
    <Page>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <Label>
            {day
              .toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
              .toUpperCase()}
          </Label>
          <Text accessibilityRole="header" style={[typography.title, { color: c.ink }]}>
            Hi, {j.profile.name}
          </Text>
        </View>
        <Target
          onPress={() => go('profile')}
          accessibilityLabel={t[4]}
          style={{
            width: 48,
            height: 48,
            backgroundColor: c.tinted,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 24,
          }}
        >
          <Text
            maxFontSizeMultiplier={1.5}
            style={{ color: c.signal, fontWeight: '800', fontSize: 20 }}
          >
            {j.profile.name.trim().slice(0, 1).toUpperCase()}
          </Text>
        </Target>
      </View>
      <View
        style={{ flexDirection: 'row', backgroundColor: c.surface, padding: 4, borderRadius: 18 }}
      >
        {Array.from({ length: 7 }, (_, i) => {
          const offset = i - ((day.getDay() + 6) % 7);
          const d = offsetDate(offset),
            on = offset === selected;
          const filled = j.training.history.some(
            (s) => s.ended && dateKey(new Date(s.ended)) === dateKey(d),
          );
          return (
            <Target
              accessibilityRole="button"
              accessibilityLabel={d.toDateString()}
              accessibilityState={{ selected: on }}
              key={i}
              onPress={() => {
                setSelected(offset);
                void Haptics.selectionAsync().catch(() => {});
              }}
              style={{
                alignItems: 'center',
                gap: 3,
                backgroundColor: on ? c.accent : 'transparent',
                borderRadius: 12,
                flex: 1,
                paddingVertical: 8,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: on ? c.accentInk : c.muted,
                }}
              >
                {d.toLocaleDateString(undefined, { weekday: small ? 'narrow' : 'short' })}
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
            </Target>
          );
        })}
      </View>

      <ImageBackground
        source={require('../assets/equipment.jpg')}
        style={{ overflow: 'hidden', borderRadius: 24, borderWidth: 1, borderColor: c.line }}
      >
        <LinearGradient
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.7 }}
          colors={['#101511', '#101511bb', '#0d141326']}
          style={{ padding: wide ? 28 : 18, gap: 10 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ height: 7, width: 7, borderRadius: 4, backgroundColor: '#c2ff39' }} />
            <Text style={{ color: '#eaffb9', fontSize: 11, fontWeight: '900', letterSpacing: 1.6 }}>
              {selected
                ? selectedDay.toLocaleDateString(undefined, { weekday: 'long' }).toUpperCase()
                : active
                  ? 'IN PROGRESS'
                  : workout.items.length
                    ? 'TODAY’S WORKOUT'
                    : 'RECOVERY DAY'}
            </Text>
          </View>
          <Text
            style={{
              color: 'white',
              fontSize: wide ? 36 : 28,
              letterSpacing: -0.8,
              fontWeight: '900',
              marginTop: 15,
              maxWidth: '90%',
            }}
          >
            {workout.name}
          </Text>
          <Text style={{ color: '#e7e8e5', fontSize: 13 }}>
            {workout.items.length
              ? workout.items.length +
                ' exercises  /  ' +
                j.profile.duration +
                ' min' +
                (!selected ? '  /  ' + recordedSets + ' of ' + plannedSets + ' sets' : '')
              : 'Easy movement and recovery'}
          </Text>
          {!selected && plannedSets > 0 && (
            <Progress value={recordedSets} max={plannedSets} label="Workout sets" c={dark} />
          )}
          <Target
            accessibilityRole="button"
            onPress={selected ? () => go('workouts', selected) : quick}
            style={({ pressed }) => ({
              alignSelf: 'flex-start',
              flexDirection: 'row',
              alignItems: 'center',
              maxWidth: '100%',
              minHeight: 48,
              backgroundColor: c.accent,
              borderRadius: 15,
              gap: 12,
              paddingHorizontal: 18,
              paddingVertical: 13,
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Text style={{ color: c.accentInk, fontWeight: '800', flexShrink: 1 }}>
              {selected ? t[12] : active ? t[13] : workout.items.length ? t[7] : t[8]}
            </Text>
            <Feather color="#101406" name="arrow-up-right" size={17} />
          </Target>
        </LinearGradient>
      </ImageBackground>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {controls.slice(0, 3).map(([icon, label, to]) => (
          <Target
            key={to}
            accessibilityRole="button"
            onPress={() => go(to)}
            style={{
              alignItems: 'center',
              gap: 8,
              flex: 1,
              backgroundColor: c.surface,
              borderRadius: 17,
              padding: 12,
              borderWidth: 1,
              borderColor: c.line,
            }}
          >
            <View style={{ borderRadius: 12, padding: 2 }}>
              <Feather name={icon} color={c.signal} size={22} />
            </View>
            <Text style={{ fontSize: 13, textAlign: 'center', color: c.ink, fontWeight: '600' }}>
              {label}
            </Text>
          </Target>
        ))}
      </View>
      <View style={{ flexDirection: small ? 'column' : 'row', gap: 10 }}>
        <StepCounter open={() => go('steps')} />
        <Target
          accessibilityRole="button"
          onPress={() => go('nutrition')}
          style={{
            flex: small ? undefined : 1,
            padding: 15,
            gap: 6,
            borderRadius: 18,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.line,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Feather name="coffee" size={17} color={c.signal} />
            <Text style={{ color: c.ink, fontWeight: '700', fontSize: 14 }}>Protein</Text>
          </View>
          <Text style={{ color: c.ink, fontWeight: '800', fontSize: 27 }}>
            {w.protein == null ? '—' : Math.round(w.protein) + ' g'}
          </Text>
          <Text style={{ color: c.muted, fontSize: 12 }}>
            {w.mealCount} meals · {t[11]}
          </Text>
        </Target>
      </View>

      <View style={{ gap: 3, backgroundColor: c.surface, borderRadius: 20, paddingHorizontal: 16 }}>
        {controls.slice(3).map(([icon, label, to]) => (
          <Target
            key={to}
            accessibilityRole="button"
            onPress={() => go(to)}
            style={{
              flexDirection: 'row',
              gap: 14,
              alignItems: 'center',
              paddingVertical: 14,
              borderBottomWidth: 0.6,
              borderColor: c.line,
            }}
          >
            <Feather name={icon} size={19} color={c.signal} />
            <Text style={{ color: c.ink, fontWeight: '700', flex: 1, fontSize: 16 }}>{label}</Text>
            <Feather name="chevron-right" color={c.muted} size={18} />
          </Target>
        ))}
      </View>
      <Label>COMING UP</Label>
      {[1, 2, 3].map((i) => (
        <Target
          key={i}
          accessibilityRole="button"
          onPress={() => go('workouts', i)}
          style={{ flexDirection: 'row', gap: 12, minHeight: 44, alignItems: 'center' }}
        >
          <Text style={{ color: c.muted, width: 52 }}>
            {offsetDate(i).toLocaleDateString(undefined, { weekday: 'short' })}
          </Text>
          <Text style={{ color: c.ink, fontWeight: '700', flex: 1 }}>
            {todayPlan(j.training, offsetDate(i)).name}
          </Text>
          <Feather
            name={todayPlan(j.training, offsetDate(i)).items.length ? 'activity' : 'moon'}
            size={16}
            color={c.muted}
          />
        </Target>
      ))}
      {!!j.training.history.length && <Label>RECENT ACTIVITY</Label>}
      {j.training.history.slice(0, 3).map((h) => (
        <Body key={h.id}>
          {h.name} · {h.ended ? new Date(h.ended).toLocaleDateString() : ''}
        </Body>
      ))}
      <Coach journal={j} save={saveCoach} go={go} />
      <Button secondary title="Achievements" icon="award" onPress={() => go('achievements')} />
    </Page>
  );
}
