import React, { useState } from 'react';
import { ImageBackground, Pressable, Text, View } from 'react-native';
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
  const workout = active ?? r;
  const controls = [
    ['video','Motion tracker','form'], ['box','3D muscles','explore'], ['camera','Scan meal','photo'],
    ['message-circle','Ask coach','assistant'], ['bar-chart-2','Progress','analytics'], ['moon','Recovery','recovery'],
  ] as const;
  return (
    <Page>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <Text numberOfLines={1} style={{fontSize:24,fontWeight:'900',color:c.ink,flex:1,letterSpacing:-.8}}>Hi, {j.profile.name}</Text>
        <Text style={{color:c.muted,fontSize:13,fontWeight:'700'}}>{day.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}</Text>
      </View>
      <ImageBackground source={require('../assets/equipment.jpg')} style={{overflow:'hidden',borderRadius:20}}>
        <LinearGradient colors={['#36040df7','#220710ce','#08090a40']} start={{x:0,y:.3}} end={{x:1,y:.8}} style={{padding:17,gap:6}}>
          <Text style={{color:'#ff8390',fontSize:11,fontWeight:'900',letterSpacing:1.5}}>{active?'IN PROGRESS':workout.items.length?'TODAY’S WORKOUT':'RECOVERY DAY'}</Text>
          <Text style={{color:'white',fontWeight:'900',fontSize:24,letterSpacing:-.8}}>{workout.name}</Text>
          <Text style={{color:'#eee',fontSize:13}}>{workout.items.length?workout.items.length+' exercises  ·  '+j.profile.duration+' min  ·  '+recordedSets+'/'+plannedSets+' sets':'Easy movement & recovery'}</Text>
          <Pressable accessibilityRole="button" onPress={quick} style={{alignSelf:'flex-start',marginTop:7,flexDirection:'row',alignItems:'center',backgroundColor:'#d91c35',borderRadius:12,gap:8,paddingHorizontal:15,paddingVertical:12}}>
            <Feather color="white" name={workout.items.length?'play':'moon'} size={16}/>
            <Text style={{color:'white',fontWeight:'800'}}>{active?t[13]:workout.items.length?t[7]:t[8]}</Text>
          </Pressable>
        </LinearGradient>
      </ImageBackground>
      <View style={{flexDirection:'row',gap:10}}>
        <StepCounter/>
        <Pressable accessibilityRole="button" onPress={()=>go('nutrition')} style={{flex:1,padding:12,gap:5,borderRadius:18,backgroundColor:c.surface}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
            <Feather name="coffee" size={17} color="#ff4052"/>
            <Text style={{color:c.ink,fontWeight:'700',fontSize:14}}>Protein</Text>
          </View>
          <Text style={{color:c.ink,fontWeight:'900',fontSize:21}}>{w.protein==null?'—':Math.round(w.protein)+' g'}</Text>
          <Text style={{color:c.muted,fontSize:12}}>{w.mealCount} meals · {t[11]}</Text>
        </Pressable>
      </View>
      <View style={{gap:9}}>
        {[controls.slice(0,3),controls.slice(3)].map((row,i)=><View key={i} style={{flexDirection:'row',gap:8}}>
          {row.map(([icon,label,to],index)=><Pressable accessibilityRole="button" key={to} onPress={()=>go(to)}
            style={({pressed})=>({flex:1,borderRadius:16,backgroundColor:c.surface,paddingVertical:13,alignItems:'center',gap:8,opacity:pressed?.65:1})}>
            <Feather name={icon} size={23} color={(i+index)%2?c.accent:'#ff4052'}/>
            <Text style={{textAlign:'center',fontWeight:'700',fontSize:12,color:c.ink}}>{label}</Text>
          </Pressable>)}
        </View>)}
      </View>
      <Coach journal={j} save={saveCoach} go={go}/>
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
      <Button secondary title="Achievements" icon="award" onPress={()=>go('achievements')}/>
    </Page>
  );
}
