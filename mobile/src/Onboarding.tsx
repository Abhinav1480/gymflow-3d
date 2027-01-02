import React, { useRef, useEffect, useMemo, useState } from 'react';
import { AppState, Text, View, ScrollView } from 'react-native';
import { WebView } from 'react-native-webview';
import { useLayout } from './design';
import { LiveTrace, useMotionOff } from './LiveTrace';
import { ink, typography } from './theme';

// Never pass profile text, contact information or journal data into the WebView.
function TrainingPreview({ group, side }: { group: string; side: string }) {
  const ref = useRef<WebView>(null);
  const quiet = useMotionOff();
  const [ready, setReady] = useState(false),
    [failed, fail] = useState(false);
  const source = useMemo(
    () => ({
      html: (require('./trainer/explorer') as typeof import('./trainer/explorer'))
        .explorerPage({
          id: 'map',
          explorer: true,
          primary: '',
          secondary: '',
          primaryRegions: [],
          secondaryRegions: [],
        })
        .replace(
          '</style>',
          'body{display:block}header,nav,.card{display:none}#figure{pointer-events:none;background:transparent}</style>',
        ),
    }),
    [],
  );
  useEffect(() => {
    if (!ready) return;
    ref.current?.injectJavaScript(
      "window.command('suspend'," +
        (AppState.currentState !== 'active') +
        ");window.command('reduced'," +
        quiet +
        ");window.command('camera'," +
        JSON.stringify(side) +
        ");window.command('select'," +
        JSON.stringify(group) +
        ');true;',
    );
  }, [ready, quiet, group, side]);
  if (failed) return null;
  return (
    <View
      style={{ height: 176, width: 118 }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <WebView
        ref={ref}
        source={source}
        style={{ backgroundColor: ink.stage }}
        scrollEnabled={false}
        originWhitelist={['*']}
        allowFileAccess={false}
        domStorageEnabled={false}
        onShouldStartLoadWithRequest={(req) =>
          req.url === 'about:blank' || req.url.startsWith('data:text/html')
        }
        onMessage={(e) => {
          const message = JSON.parse(e.nativeEvent.data);
          if (message.type === 'ready') setReady(true);
          if (message.type === 'error') fail(true);
        }}
        onRenderProcessGone={() => fail(true)}
        onError={() => fail(true)}
      />
    </View>
  );
}
const titles = ['Your profile', 'Your goals', 'Training space', 'Daily habits', 'Your schedule'];
const focus: Record<string, string> = {
  Strength: 'Chest',
  Mobility: 'Shoulders',
  Endurance: 'Calves',
  Consistency: 'Abs',
  Dumbbells: 'Biceps',
  Barbell: 'Quadriceps',
  Bench: 'Chest',
  'Cable machine': 'Triceps',
  'Resistance band': 'Shoulders',
  'Pull-up bar': 'Lats',
  Chair: 'Quadriceps',
  Mat: 'Abs',
  Walking: 'Calves',
  Cycling: 'Quadriceps',
  'Team sports': 'Hamstrings',
};

import { Field, Label, Choices, Button, Body, usePalette } from './ui';
import { defaultProfile, type Profile } from './storage';
import { weekdays } from './trainingModel';
export default function Onboarding({
  initial,
  onDone,
  onBack,
}: {
  initial?: Profile;
  onDone: (p: Profile) => void;
  onBack?: () => void;
}) {
  const [p, set] = useState<Profile>(
      initial
        ? {
            ...initial,
            experience: initial.experience === 'Experienced' ? 'Advanced' : initial.experience,
          }
        : defaultProfile,
    ),
    [step, go] = useState(0);
  const c = usePalette();
  const { page } = useLayout();
  const scroll = useRef<ScrollView>(null);
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [step]);
  const choices = [[], p.goals, p.equipment, p.activities, []][step];
  const group =
    focus[choices[choices.length - 1]] ??
    ['Chest', 'Abs', 'Shoulders', 'Calves', 'Quadriceps'][step];
  const side = ['Hamstrings', 'Calves', 'Lats'].includes(group)
    ? 'rear'
    : step === 1 && p.experience === 'Intermediate'
      ? 'side'
      : 'front';
  function field<K extends keyof Profile>(k: K, value: Profile[K]) {
    set((old) => ({ ...old, [k]: value }));
  }
  function pick(k: 'equipment' | 'goals' | 'activities', v: string) {
    field(k, p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v]);
  }
  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={page}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <Label>
        FORGE / STEP {step + 1} OF {titles.length}
      </Label>
      <LiveTrace
        label="Profile steps"
        ticks={titles.length}
        fraction={(step + 1) / titles.length}
        height={12}
        color={c.signal}
        track={c.line}
      />
      <View
        style={{
          paddingLeft: 16,
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: ink.stage,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={[typography.title, { color: ink.ink }]}>
            {titles[step]}
          </Text>
        </View>
        <TrainingPreview group={group} side={side} />
      </View>
      {step === 0 ? (
        <>
          <Label>YOUR NAME</Label>
          <Field
            placeholder="First name"
            maxLength={48}
            value={p.name}
            onChangeText={(v) => field('name', v)}
          />
          <Label>AGE RANGE</Label>
          <Choices
            options={['13–17', '18–39', '40–59', '60+']}
            selected={[p.ageRange]}
            toggle={(v) => field('ageRange', v)}
          />
        </>
      ) : step === 1 ? (
        <>
          <Label>EXPERIENCE</Label>
          <Choices
            options={['Beginner', 'Intermediate', 'Advanced']}
            selected={[p.experience]}
            toggle={(v) => field('experience', v)}
          />
          <Label>GOALS</Label>
          <Choices
            options={['Consistency', 'Strength', 'Mobility', 'Endurance']}
            selected={p.goals}
            toggle={(v) => pick('goals', v)}
          />
        </>
      ) : step === 2 ? (
        <>
          <Label>LOCATION</Label>
          <Choices
            options={['Home', 'Gym', 'Both']}
            selected={[p.location]}
            toggle={(v) => field('location', v)}
          />
          <Label>AVAILABLE EQUIPMENT</Label>
          <Choices
            options={[
              'Dumbbells',
              'Barbell',
              'Bench',
              'Cable machine',
              'Resistance band',
              'Pull-up bar',
              'Mat',
              'Chair',
            ]}
            selected={p.equipment}
            toggle={(v) => pick('equipment', v)}
          />
        </>
      ) : step === 3 ? (
        <>
          <Label>PREFERRED ACTIVITIES</Label>
          <Choices
            options={['Strength', 'Walking', 'Cycling', 'Mobility', 'Team sports']}
            selected={p.activities}
            toggle={(v) => pick('activities', v)}
          />
          <Label>FOOD PREFERENCE</Label>
          <Choices
            options={['No preference', 'Vegetarian', 'Vegan', 'Pescatarian']}
            selected={[p.diet]}
            toggle={(v) => field('diet', v)}
          />
        </>
      ) : (
        <>
          <Label>AVAILABLE DAYS</Label>
          <Choices
            options={weekdays}
            selected={p.days.map((d) => weekdays[d])}
            toggle={(v) => {
              const d = weekdays.indexOf(v);
              field('days', p.days.includes(d) ? p.days.filter((a) => a !== d) : [...p.days, d]);
            }}
          />
          <Label>SESSION LENGTH</Label>
          <Choices
            options={['15 min', '25 min', '35 min', '45 min']}
            selected={[p.duration + ' min']}
            toggle={(v) => field('duration', parseInt(v))}
          />
          <Label>EXERCISE LIMITATIONS · OPTIONAL</Label>
          <Field
            value={p.limitations}
            onChangeText={(v) => field('limitations', v)}
            maxLength={400}
            placeholder="Movements you need to avoid"
          />
          <Body>
            Leave space for recovery. If a movement hurts or makes you dizzy, stop and check in with
            a trusted adult or qualified professional.
          </Body>
        </>
      )}
      <Button
        title={
          step === titles.length - 1 ? (initial ? 'Save profile' : 'Open my dashboard') : 'Continue'
        }
        icon="arrow-right"
        disabled={!p.name.trim()}
        onPress={() =>
          step < titles.length - 1 ? go(step + 1) : onDone({ ...p, name: p.name.trim() })
        }
      />
      {(step > 0 || onBack) && (
        <Button secondary title="Back" onPress={() => (step ? go(step - 1) : onBack?.())} />
      )}
    </ScrollView>
  );
}
