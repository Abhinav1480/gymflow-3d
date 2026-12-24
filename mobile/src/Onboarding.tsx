import React, { useState } from 'react';
import { View, Text, Image } from 'react-native';
import {
  Page,
  Field,
  Title,
  Label,
  Choices,
  Button,
  Body,
  usePalette,
} from './ui';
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
  const [p, set] = useState<Profile>(initial ? {...initial, experience: initial.experience === 'Experienced' ? 'Advanced' : initial.experience} : defaultProfile),
    [step, go] = useState(0);
  const c = usePalette();
  function field<K extends keyof Profile>(k: K, value: Profile[K]) {
    set((old) => ({ ...old, [k]: value }));
  }
  function pick(k: 'equipment' | 'goals' | 'activities', v: string) {
    field(k, p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v]);
  }
  return (
    <Page>
      <Label>GYMFLOW / TRAINING PROFILE</Label>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[0, 1, 2].map((n) => (
          <View
            key={n}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              backgroundColor: n <= step ? c.accent : c.line,
            }}
          />
        ))}
      </View>
      {step === 0 && !initial && (
        <Image
          source={require('../assets/equipment.jpg')}
          accessibilityLabel="GymFlow training equipment"
          style={{ width: '100%', height: 145, borderRadius: 18 }}
        />
      )}
      <Title>
        {['Meet your coach.', 'Your training space.', 'Set your rhythm.'][step]}
      </Title>
      {step === 0 ? (
        <>
          <Body>
            Choose your current experience. Your coach will plan practice days, time for recovery and a gradual path forward.
          </Body>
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
      ) : step === 1 ? (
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
          <Label>PREFERRED ACTIVITIES</Label>
          <Choices
            options={[
              'Strength',
              'Walking',
              'Cycling',
              'Mobility',
              'Team sports',
            ]}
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
              field(
                'days',
                p.days.includes(d)
                  ? p.days.filter((a) => a !== d)
                  : [...p.days, d],
              );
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
            Leave space for recovery. If a movement hurts or makes you dizzy,
            stop and check in with a trusted adult or qualified professional.
          </Body>
        </>
      )}
      <Button
        title={
          step === 2
            ? initial
              ? 'Save profile'
              : 'Open my dashboard'
            : 'Continue'
        }
        icon="arrow-right"
        disabled={!p.name.trim()}
        onPress={() =>
          step < 2 ? go(step + 1) : onDone({ ...p, name: p.name.trim() })
        }
      />
      {(step > 0 || onBack) && (
        <Button
          secondary
          title="Back"
          onPress={() => (step ? go(step - 1) : onBack?.())}
        />
      )}
    </Page>
  );
}
