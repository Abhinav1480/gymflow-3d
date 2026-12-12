import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { isQuiet, reminderOccurrences } from './model';
import type { Category, Preferences } from './model';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
const channel = 'gymflow-reminders';
const label: Record<Category, string> = {
  hydration: 'Time for a water break?',
  workout: 'Your planned session is in your planner.',
  rest: 'Today is a planned recovery day.',
  meal: 'Your meal diary is ready when you are.',
  summary: 'Your weekly activity review is ready.',
  timer: 'Your rest timer has finished.',
};
async function channelSetup() {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(channel, {
      name: 'GymFlow reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
}
async function ensurePermission() {
  await channelSetup();
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted)
    permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted)
    throw Error(
      'Reminders need notification permission. Enable notifications in device settings or turn the categories off.',
    );
}
let queue = Promise.resolve();
function serialize(work: () => Promise<void>) {
  const next = queue.catch(() => {}).then(work);
  queue = next;
  return next;
}
export function clearWellnessNotifications() {
  return serialize(async () => {
    const existing = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      existing
        .filter((n) => n.content.data?.owner === channel)
        .map((n) =>
          Notifications.cancelScheduledNotificationAsync(n.identifier),
        ),
    );
  });
}
export function applyReminders(
  preferences: Preferences,
  days: number[],
  exceptions: Record<string, boolean> = {},
  requestPermission = true,
) {
  return serialize(async () => {
    const jobs = reminderOccurrences(preferences, days, exceptions, new Date());
    if (Object.values(preferences.enabled).some(Boolean)) {
      if (requestPermission) await ensurePermission();
      else if (!(await Notifications.getPermissionsAsync()).granted) return;
    }
    const existing = (
      await Notifications.getAllScheduledNotificationsAsync()
    ).filter((n) => n.content.data?.owner === channel);
    const ids = new Set(existing.map((n) => n.identifier));
    const wanted = new Map<
      string,
      { category: Category; trigger: Notifications.NotificationTriggerInput }
    >();
    for (const job of jobs) {
      const base = { hour: job.hour, minute: job.minute, channelId: channel };
      const trigger: Notifications.NotificationTriggerInput = job.at
        ? {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: job.at,
            channelId: channel,
          }
        : job.day !== undefined
          ? {
              ...base,
              type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
              weekday: job.day + 1,
            }
          : { ...base, type: Notifications.SchedulableTriggerInputTypes.DAILY };
      const id = [
        channel,
        job.category,
        job.at?.getTime() ?? job.day ?? 'daily',
        job.hour,
        job.minute,
      ].join('.');
      wanted.set(id, { category: job.category, trigger });
    }
    for (const n of existing) {
      if (
        !wanted.has(n.identifier) &&
        (n.content.data?.category !== 'timer' || !preferences.enabled.timer)
      )
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
    for (const [identifier, job] of wanted) {
      if (ids.has(identifier)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title: 'GymFlow 3D',
          body: label[job.category],
          data: { owner: channel, category: job.category },
        },
        trigger: job.trigger,
      });
    }
  });
}
export async function scheduleRestEnd(
  preferences: Preferences,
  endTime: number,
  identifier?: string,
) {
  const date = new Date(endTime);
  if (
    !preferences.enabled.timer ||
    endTime <= Date.now() ||
    isQuiet(date.getHours() * 60 + date.getMinutes(), preferences)
  )
    return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await channelSetup();
  return Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: 'GymFlow 3D',
      body: label.timer,
      data: { owner: channel, category: 'timer' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: channel,
    },
  });
}
export async function cancelRestEnd(id?: string) {
  if (id) await Notifications.cancelScheduledNotificationAsync(id);
}
