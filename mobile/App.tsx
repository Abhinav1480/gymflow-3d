import 'react-native-gesture-handler';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {useFonts} from 'expo-font';
import {MotionProvider} from './src/LiveTrace';
import { Skeleton, useLayout, IconKey, Target, Viewport, Progress, typography } from './src/design';
import { StepsScreen } from './src/StepsScreen';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Pressable,
  StatusBar,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import * as Splash from 'expo-splash-screen';
import type { Session } from '@supabase/supabase-js';
import { LanguageContext } from './src/language';
import { StepCounterProvider } from './src/StepCounter';
import Onboarding from './src/Onboarding';
import { ApplicationUpdates, UpdateCheckRecorder } from './src/ApplicationUpdates';
import { restartBlock } from './src/updateModel';
import ProfileView, { unregisterPush } from './src/ProfileView';
import Training from './src/Training';
import Trainer from './src/Trainer';
import Wellness, { emptyWellness, getWellnessSummary } from './src/Wellness';
import { applyReminders, clearWellnessNotifications } from './src/wellness/notifications';
import { syncWorkoutWidget } from './src/wellness/widget';
import { FormAssistant } from './src/wellness/FormAssistant';
import { Home, copy, type Screen } from './src/Home';
import { cloud, load, save, erase, sync, type Journal, type Profile } from './src/storage';
import { initialTraining, todayPlan, startSession } from './src/trainingModel';
import { Page, Card, Label, Title, Body, Button, dark, bright, Theme } from './src/ui';

Splash.setOptions({ duration: 400, fade: true });
void Splash.preventAutoHideAsync().catch(() => {});
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const tabs = ['home', 'workouts', 'explore', 'steps', 'nutrition', 'profile'] as const;
const icons = ['home', 'calendar', 'box', 'activity', 'coffee', 'user'] as const;
export default function App() {
  const [fonts, fontError]=useFonts({
    BarlowExtra:require('@expo-google-fonts/barlow-condensed/800ExtraBold/BarlowCondensed_800ExtraBold.ttf'),
    BarlowBold:require('@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf'),
  });
  const [viewport, measure] = useState<{ width: number; height: number } | null>(null);
  if (!fonts && !fontError) return null;
  return (
    <GestureHandlerRootView style={{flex:1}}><MotionProvider><SafeAreaProvider>
      <UpdateCheckRecorder />
      <View
        style={{ flex: 1 }}
        onLayout={({
          nativeEvent: {
            layout: { width, height },
          },
        }) => {
          if (width && height && !Keyboard.isVisible())
            measure((old) =>
              old?.width === width && old.height === height ? old : { width, height },
            );
        }}
      >
        <Viewport.Provider value={viewport}>
          <StepCounterProvider>
            <Root />
          </StepCounterProvider>
        </Viewport.Provider>
      </View>
    </SafeAreaProvider></MotionProvider></GestureHandlerRootView>
  );
}
function Root() {
  const { rail, compact, small } = useLayout();
  const [journal, setJournal] = useState<Journal | null>(null),
    [session, setSession] = useState<Session | null>(null),
    [screen, screenTo] = useState<Screen>('home');
  const [loading, wait] = useState(true),
    [error, fail] = useState(''),
    [status, setStatus] = useState('Saved on device'),
    [edit, setEdit] = useState(false),
    [attempt, retry] = useState(0);
  const [demo, demoTo] = useState<string>(),
    [muscle, setMuscle] = useState<string>();
  const owner = useRef('guest'),
    current = useRef<Journal | null>(null),
    writes = useRef(Promise.resolve()),
    busySync = useRef(false),
    epoch = useRef(0),
    initialized = useRef(false);
  useEffect(() => {
    if (!loading)
      void syncWorkoutWidget(journal?.training).catch(() =>
        setStatus('Could not refresh the home screen widget'),
      );
  }, [loading, journal?.training.week, journal?.training.exceptions]);
  useEffect(() => {
    if (loading || !journal) return;
    const days = journal.training.week.flatMap((r, i) => (r.items.length ? [i] : []));
    const exceptions = Object.fromEntries(
      Object.entries(journal.training.exceptions).map(([date, r]) => [date, r.items.length > 0]),
    );
    const refresh = () =>
      void applyReminders(journal.wellness.reminders, days, exceptions, false).catch(() =>
        setStatus('Reminder schedule needs attention'),
      );
    refresh();
    const watch = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => watch.remove();
  }, [loading, journal?.training.week, journal?.training.exceptions, journal?.wellness.reminders]);
  const show = (j: Journal | null) => {
    current.current = j;
    setJournal(j);
  };
  const persist = (j: Journal) => {
    const id = owner.current;
    show(j);
    setStatus('Saving…');
    writes.current = writes.current.catch(() => {}).then(() => save(id, j));
    void writes.current
      .then(() => {
        if (owner.current === id) setStatus('Saved on device');
      })
      .catch((e) => {
        if (owner.current === id) {
          setStatus('Local save failed');
          Alert.alert('Could not save your changes', message(e));
        }
      });
  };
  const [planDay, setPlanDay] = useState(0);
  const go = (s: Screen, offset = 0) => {
    setPlanDay(offset);
    setEdit(false);
    setMuscle(undefined);
    demoTo(undefined);
    screenTo(s);
    void Haptics.selectionAsync().catch(() => {});
  };
  useEffect(() => {
    let live = true;
    initialized.current = false;
    async function switchUser(s: Session | null) {
      const id = s?.user.id ?? 'guest';
      if (initialized.current && id === owner.current) {
        if (live) setSession(s);
        return;
      }
      initialized.current = true;
      const ticket = ++epoch.current;
      owner.current = id;
      if (!live) return;
      wait(true);
      fail('');
      setSession(s);
      setEdit(false);
      screenTo('home');
      show(null);
      try {
        await writes.current.catch(() => {});
        let j = await load(id);
        if (s) {
          try {
            const result = await sync(s);
            if (result === 'restored') j = await load(id);
            if (!j) {
              const guest = await load('guest');
              if (guest) {
                await save(id, guest);
                j = guest;
                await erase('guest');
              }
            }
            setStatus(
              result === 'conflict' ? 'Another device has newer changes' : 'Account journal ready',
            );
          } catch (e) {
            if (!j) throw e;
            setStatus('Offline · saved on device');
          }
        } else setStatus('Saved on device');
        if (live && ticket === epoch.current) show(j);
      } catch (e) {
        if (live && ticket === epoch.current) fail(message(e));
      } finally {
        if (live && ticket === epoch.current) {
          wait(false);
          void Splash.hideAsync().catch(() => {});
        }
      }
    }
    const sub = cloud?.auth.onAuthStateChange((_event, s) => {
      setTimeout(() => {
        if (live) void switchUser(s);
      }, 0);
    }).data.subscription;
    if (!cloud) void switchUser(null);
    else
      cloud.auth
        .getSession()
        .then(({ data, error: e }) => {
          if (!live) return;
          if (e) throw e;
          void switchUser(data.session);
        })
        .catch((e) => {
          if (live) {
            fail(message(e));
            wait(false);
            void Splash.hideAsync();
          }
        });
    const life = AppState.addEventListener('change', (v) => {
      if (v === 'active') cloud?.auth.startAutoRefresh();
      else cloud?.auth.stopAutoRefresh();
    });
    return () => {
      live = false;
      sub?.unsubscribe();
      life.remove();
    };
  }, [attempt]);
  async function backup(manual = false) {
    if (!session || busySync.current) return;
    const id = session.user.id;
    busySync.current = true;
    try {
      await writes.current;
      const before = current.current;
      const result = await sync(session);
      if (id !== owner.current) return;
      if (result === 'restored') {
        const restored = await load(id);
        if (before === current.current) show(restored);
      }
      if (result === 'conflict') {
        setStatus('Sync paused · another device has changes');
        if (manual)
          Alert.alert(
            'Choose a journal',
            'Export your local journal first if you want to keep both copies. Restoring replaces this device’s journal.',
            [
              { text: 'Keep local', style: 'cancel' },
              {
                text: 'Restore cloud copy',
                onPress: async () => {
                  try {
                    await writes.current;
                    const result = await sync(session, true);
                    if (result !== 'restored') throw new Error('The journal changed. Try again.');
                    const restored = await load(id);
                    if (owner.current === id) {
                      show(restored);
                      setStatus('Cloud copy restored');
                    }
                  } catch (e) {
                    Alert.alert('Restore failed', message(e));
                  }
                },
              },
            ],
          );
      } else setStatus('Cloud backup current');
    } catch (e) {
      setStatus('Saved on device · backup pending');
      if (manual) throw e;
    } finally {
      busySync.current = false;
    }
  }
  useEffect(() => {
    if (!journal || !session) return;
    const timer = setTimeout(() => {
      void backup();
    }, 1800);
    const repeat = setInterval(() => {
      void backup();
    }, 60000);
    return () => {
      clearTimeout(timer);
      clearInterval(repeat);
    };
  }, [journal, session]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (edit) {
        setEdit(false);
        return true;
      }
      if (screen !== 'home') {
        go('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [edit, screen]);
  function applyProfile(profile: Profile) {
    if (!journal || profile.experience !== journal.profile.experience)
      profile = { ...profile, levelSince: Date.now() };
    if (journal) persist({ ...journal, profile });
    else
      persist({
        version: 1,
        profile,
        training: initialTraining(profile),
        wellness: emptyWellness,
        light: false,
        language: 'English',
        playlist: '',
      });
    setEdit(false);
    go('home');
  }
  async function logout() {
    await writes.current;
    await unregisterPush();
    await clearWellnessNotifications();
    const r = await cloud?.auth.signOut({ scope: 'local' });
    if (r?.error) throw r.error;
  }
  async function remove() {
    await writes.current;
    const id = owner.current;
    if (session && cloud) {
      const r = await cloud.rpc('delete_my_account');
      if (r.error) throw r.error;
    }
    await clearWellnessNotifications();
    await erase(id);
    if (session) {
      await cloud?.auth.signOut({ scope: 'local' });
    }
    show(null);
    go('home');
  }
  const c = journal?.light ? bright : dark,
    t = copy[journal?.language ?? 'English'];
  const quick = () => {
    if (!journal) return;
    if (journal.training.active) {
      go('session');
      return;
    }
    const r = todayPlan(journal.training);
    if (!r.items.length) {
      go('recovery');
      return;
    }
    persist({
      ...journal,
      training: { ...journal.training, active: startSession(r) },
    });
    go('session');
  };
  const stepTitle = { English: 'Steps', हिन्दी: 'कदम', తెలుగు: 'అడుగులు' }[
    journal?.language ?? 'English'
  ];
  const tabTitles = [t[0], t[1], '3D', stepTitle, t[3], t[4]];
  const tab = tabs.includes(screen as (typeof tabs)[number])
    ? screen
    : screen === 'photo'
      ? 'nutrition'
      : screen === 'form'
        ? 'home'
        : ['session', 'analytics', 'assistant'].includes(screen)
          ? 'workouts'
          : 'profile';
  return (
    <LanguageContext.Provider value={journal?.language ?? 'English'}>
      <Theme.Provider value={c}>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <StatusBar
            barStyle={journal?.light ? 'dark-content' : 'light-content'}
            backgroundColor={c.bg}
          />
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {loading ? (
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 16,
                }}
              >
                <Image
                  source={require('./assets/monochrome.png')}
                  style={{ width: 86, height: 86, borderRadius: 20, tintColor: c.signal }}
                />
                <Skeleton c={c}/><ActivityIndicator color={c.signal} />
              </View>
            ) : error ? (
              <Page>
                <Title>Journal unavailable</Title>
                <Body>{error}</Body>
                <Button title="Try again" onPress={() => retry(attempt + 1)} />
              </Page>
            ) : !journal || edit ? (
              <Onboarding
                initial={journal?.profile}
                onDone={applyProfile}
                onBack={journal ? () => setEdit(false) : undefined}
              />
            ) : (
              <>
                {!compact && (screen !== 'explore' || !!demo) && (
                  <View
                    style={{
                      width: '100%',
                      maxWidth: 960,
                      alignSelf: 'center',
                      paddingHorizontal: 16,
                      paddingVertical: 3,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <Target
                      accessibilityLabel="Home"
                      onPress={() => go('home')}
                      style={{
                        minHeight: 44,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        flexShrink: 1,
                      }}
                    >
                      <Feather name="zap" size={23} color={c.signal} />
                      <Text
                        style={{
                          fontSize: 18,
                          fontWeight: '900',
                          fontStyle: 'italic',
                          letterSpacing: -0.6,
                          color: c.ink,
                        }}
                      >
                        FORGE
                      </Text>
                    </Target>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {journal.training.active && screen !== 'session' && (
                        <IconKey
                          c={c}
                          name="play"
                          label="Resume workout"
                          selected
                          onPress={() => go('session')}
                        />
                      )}
                      <IconKey
                        c={c}
                        name="bell"
                        label="Reminder settings"
                        selected={screen === 'reminders'}
                        onPress={() => go('reminders')}
                      />
                    </View>
                  </View>
                )}
                <View style={{ flex: 1, flexDirection: rail ? 'row-reverse' : 'column' }}>
                  <View style={{ flex: 1 }}>
                    {screen === 'home' ? (
                      <Home saveCoach={persist} j={journal} go={go} quick={quick} />
                    ) : screen === 'steps' ? (
                      <StepsScreen />
                    ) : screen === 'explore' ? (
                      <View style={{ flex: 1 }}>
                        <Trainer
                          exercise={demo}
                          explorer={!demo}
                          onMuscleSelect={(v) => {
                            go('workouts');
                            setMuscle(v);
                          }}
                        />
                      </View>
                    ) : screen === 'updates' ? (
                      <ApplicationUpdates
                        signedIn={Boolean(session)}
                        activeWorkout={Boolean(journal.training.active)}
                        back={() => go('profile')}
                        prepareRestart={async () => {
                          const journalOwner = owner.current;
                          // Drain writes in case another edit queued while the first promise settled.
                          do {
                            const pending = writes.current;
                            await pending;
                            if (pending === writes.current) break;
                          } while (true);
                          const blocked = restartBlock(
                            Boolean(current.current?.training.active),
                            busySync.current,
                          );
                          if (blocked || journalOwner !== owner.current)
                            throw Error(blocked || 'The account changed. Check again.');
                        }}
                      />
                    ) : screen === 'profile' ? (
                      <ProfileView
                        j={journal}
                        update={persist}
                        go={go}
                        edit={() => setEdit(true)}
                        session={session}
                        status={status}
                        sync={() => backup(true)}
                        remove={remove}
                        logout={logout}
                      />
                    ) : screen === 'form' ? (
                      <FormAssistant light={journal.light} />
                    ) : screen === 'achievements' ? (
                      <Achievements j={journal} />
                    ) : screen === 'photo' ||
                      screen === 'nutrition' ||
                      screen === 'reminders' ||
                      screen === 'recovery' ? (
                      <Wellness
                        key={screen}
                        startPhoto={screen === 'photo'}
                        section={screen === 'photo' ? 'nutrition' : screen}
                        light={journal.light}
                        workoutDays={journal.training.week.flatMap((r, i) =>
                          r.items.length ? [i] : [],
                        )}
                        value={journal.wellness}
                        onPlanner={() => go('workouts')}
                        onChange={(wellness) => persist({ ...current.current!, wellness })}
                      />
                    ) : (
                      <Training
                        view={screen}
                        initialOffset={planDay}
                        data={journal.training}
                        profile={journal.profile}
                        notifications={journal.wellness.reminders}
                        protein={getWellnessSummary(journal.wellness).protein}
                        light={journal.light}
                        muscle={muscle}
                        onDemo={(id) => {
                          go('explore');
                          demoTo(id);
                        }}
                        onChange={(training) => persist({ ...current.current!, training })}
                      />
                    )}
                  </View>
                  <View
                    style={{
                      width: rail ? 88 : '100%',
                      flexShrink: 0,
                      backgroundColor: c.bg,
                      borderTopWidth: rail ? 0 : 1,
                      borderRightWidth: rail ? 1 : 0,
                      borderColor: c.line,
                    }}
                  >
                    <ScrollView
                      horizontal={!rail}
                      keyboardShouldPersistTaps="handled"
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{
                        flexGrow: 1,
                        alignItems: 'stretch',
                        justifyContent: 'center',
                        paddingVertical: 5,
                        paddingHorizontal: 4,
                      }}
                    >
                      {tabs.map((v, i) => {
                        const selected = v === tab,
                          color = selected ? c.signal : c.muted;
                        return (
                          <Target
                            key={v}
                            accessibilityRole="tab"
                            accessibilityLabel={i === 2 ? t[2] : tabTitles[i]}
                            accessibilityState={{ selected }}
                            onPress={() => go(v)}
                            style={{
                              flex: 1,
                              minWidth: rail ? 70 : 48,
                              alignItems: 'center',
                              justifyContent: 'center',
                              minHeight: rail ? (compact ? 52 : 68) : 55,
                              paddingVertical: compact ? 2 : 4,
                              gap: compact ? 1 : 4,
                            }}
                          >
                            <View
                              style={{
                                paddingHorizontal: 10,
                                paddingVertical: 4,
                                borderRadius: 12,
                                backgroundColor: selected ? c.tinted : 'transparent',
                              }}
                            >
                              <Feather name={icons[i]} size={21} color={color} />
                            </View>
                            <Text
                              style={{
                                color,
                                textAlign: 'center',
                                fontSize: small ? 10 : 11,
                                fontWeight: selected ? '800' : '600',
                              }}
                            >
                              {tabTitles[i]}
                            </Text>
                          </Target>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>
              </>
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Theme.Provider>
    </LanguageContext.Provider>
  );
}
function Achievements({ j }: { j: Journal }) {
  const c = j.light ? bright : dark;
  const sessions = j.training.history.filter((s) => s.items.some((i) => i.records.length));
  const dates = new Set(sessions.map((s) => new Date(s.started).toDateString()));
  const awards = [
    ['First session', sessions.length > 0, 'Log your first workout set and finish the session.'],
    [
      'Recovery check-in',
      Object.keys(j.wellness.recovery).length > 0,
      'Take a moment to check in on your recovery.',
    ],
    [
      'Movement library',
      j.training.favorites.length >= 5,
      'Save five exercises you want to learn.',
    ],
    [
      'Training rhythm',
      dates.size >= 3,
      'Record activity on three different days, at your own pace.',
    ],
  ] as const;
  return (
    <Page>
      <Title>Achievements</Title><Body>All-time milestones · Includes workouts outside your progress window.</Body>
      <Label>
        {awards.filter((a) => a[1]).length} OF {awards.length} EARNED
      </Label>
      <Progress
        value={awards.filter((a) => a[1]).length}
        max={awards.length}
        label="Achievements earned"
        c={c}
      />
      {awards.map(([title, done, detail], index) => (
        <Card key={title}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View
              style={{ padding: 12, borderRadius: 16, backgroundColor: done ? c.tinted : c.raised }}
            >
              <Feather
                size={24}
                color={done ? c.signal : c.muted}
                name={(['award', 'moon', 'bookmark', 'calendar'] as const)[index]}
              />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Label>{done ? 'EARNED' : 'IN PROGRESS'}</Label>
              <Text style={[typography.h, { color: c.ink }]}>{title}</Text>
            </View>
          </View>
          <Body>{detail}</Body>
        </Card>
      ))}
    </Page>
  );
}
