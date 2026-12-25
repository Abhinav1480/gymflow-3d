import * as Haptics from 'expo-haptics';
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
  go: (s: Screen,offset?:number) => void;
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
  const workout = selected ? planned : active ?? r;
  const controls = [
    ['video','Motion tracker','form'], ['box','3D muscles','explore'], ['camera','Scan meal','photo'],
    ['message-circle','Ask coach','assistant'], ['bar-chart-2','Progress','analytics'], ['moon','Recovery','recovery'],
  ] as const;
  return (
    <Page>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <Text numberOfLines={1} style={{fontSize:24,fontWeight:'900',color:c.ink,flex:1,letterSpacing:-.8}}>Welcome, {j.profile.name}</Text>
        <Text style={{color:c.muted,fontSize:13,fontWeight:'700'}}>{day.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}</Text>
      </View>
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
                onPress={() => {setSelected(offset);void Haptics.selectionAsync().catch(()=>{})}}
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

      <ImageBackground source={require('../assets/equipment.jpg')} style={{overflow:'hidden',borderRadius:23}}>
        <LinearGradient colors={['#080a0ad9','#080a0a40','#070909ef']} style={{padding:19,gap:8}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <View style={{height:7,width:7,borderRadius:4,backgroundColor:'#c2ff39'}}/>
            <Text style={{color:'#eaffb9',fontSize:11,fontWeight:'900',letterSpacing:1.6}}>{selected?selectedDay.toLocaleDateString(undefined,{weekday:'long'}).toUpperCase():active?'IN PROGRESS':workout.items.length?'TODAY’S WORKOUT':'RECOVERY DAY'}</Text>
          </View>
          <Text style={{color:'white',fontSize:29,letterSpacing:-1,fontWeight:'900',marginTop:26}}>{workout.name}</Text>
          <Text style={{color:'#e7e8e5',fontSize:13}}>{workout.items.length?workout.items.length+' exercises  /  '+j.profile.duration+' min'+(!selected?'  /  '+recordedSets+' of '+plannedSets+' sets':''):'Easy movement and recovery'}</Text>
          {!selected&&plannedSets>0&&<View style={{height:3,backgroundColor:'#ffffff38',marginVertical:5}}><View style={{height:3,backgroundColor:'#c2ff39',width:(Math.min(1,recordedSets/plannedSets)*100+'%') as any}}/></View>}
          <Pressable accessibilityRole="button" onPress={selected?()=>go('workouts',selected):quick} style={({pressed})=>({alignSelf:'flex-start',flexDirection:'row',alignItems:'center',backgroundColor:'#c2ff39',borderRadius:25,gap:12,paddingHorizontal:18,paddingVertical:13,opacity:pressed?.75:1})}>
            <Text style={{color:'#101406',fontWeight:'900'}}>{selected?t[12]:active?t[13]:workout.items.length?t[7]:t[8]}</Text>
            <Feather color="#101406" name="arrow-up-right" size={17}/>
          </Pressable>
        </LinearGradient>
      </ImageBackground>
      <View style={{flexDirection:'row',justifyContent:'space-between'}}>
        {controls.slice(0,3).map(([icon,label,to])=><Pressable key={to} accessibilityRole="button" onPress={()=>go(to)} style={{alignItems:'center',gap:7,flex:1}}>
          <View style={{backgroundColor:c.surface,borderRadius:26,padding:14}}><Feather name={icon} color={j.light?c.ink:c.accent} size={22}/></View>
          <Text style={{fontSize:12,color:c.ink,fontWeight:'700'}}>{label}</Text>
        </Pressable>)}
      </View>
      <View style={{flexDirection:'row',gap:10}}>
        <StepCounter open={()=>go('steps')}/>
        <Pressable accessibilityRole="button" onPress={()=>go('nutrition')} style={{flex:1,padding:12,gap:5,borderRadius:18,backgroundColor:c.surface}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
            <Feather name="coffee" size={17} color="#b8ea42"/>
            <Text style={{color:c.ink,fontWeight:'700',fontSize:14}}>Protein</Text>
          </View>
          <Text style={{color:c.ink,fontWeight:'900',fontSize:21}}>{w.protein==null?'—':Math.round(w.protein)+' g'}</Text>
          <Text style={{color:c.muted,fontSize:12}}>{w.mealCount} meals · {t[11]}</Text>
        </Pressable>
      </View>

      <View style={{gap:4}}>
      {controls.slice(3).map(([icon,label,to])=><Pressable key={to} accessibilityRole="button" onPress={()=>go(to)} style={{flexDirection:'row',gap:14,alignItems:'center',paddingVertical:14,borderBottomWidth:.6,borderColor:c.line}}>
        <Feather name={icon} size={19} color={c.muted}/><Text style={{color:c.ink,fontWeight:'700',flex:1,fontSize:16}}>{label}</Text><Feather name="chevron-right" color={c.muted} size={18}/>
      </Pressable>)}</View>
      <Label>COMING UP</Label>
      {[1,2,3].map(i=><Pressable key={i} accessibilityRole="button" onPress={()=>go('workouts',i)} style={{flexDirection:'row',gap:12,minHeight:44,alignItems:'center'}}><Text style={{color:c.muted,width:52}}>{offsetDate(i).toLocaleDateString(undefined,{weekday:'short'})}</Text><Text style={{color:c.ink,fontWeight:'700',flex:1}}>{todayPlan(j.training,offsetDate(i)).name}</Text><Feather name={todayPlan(j.training,offsetDate(i)).items.length?'activity':'moon'} size={16} color={c.muted}/></Pressable>)}
      {!!j.training.history.length&&<Label>RECENT ACTIVITY</Label>}
      {j.training.history.slice(0,3).map(h=><Body key={h.id}>{h.name} · {h.ended?new Date(h.ended).toLocaleDateString():''}</Body>)}
      <Coach journal={j} save={saveCoach} go={go}/>
      <Button secondary title="Achievements" icon="award" onPress={()=>go('achievements')}/>
    </Page>
  );
}
