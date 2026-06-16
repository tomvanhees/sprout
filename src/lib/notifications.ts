// Local watering/care reminders. These are best-effort: local notifications are
// constrained (OS pending-limits, they won't fire if the app is force-killed,
// DST), so we schedule a rolling window of daily summaries and reschedule on
// every data change / app foreground. True push needs the future backend.

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { CareTask, Settings, TaskKind } from '@/types';
import { DateOnly, addDays, isOnOrBefore, parseDateOnly, todayISO } from '@/lib/dates';
import { taskDef } from '@/lib/taskDefinitions';

const HORIZON_DAYS = 14;

export async function requestPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

export async function cancelAll(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}

function summarize(tasks: CareTask[], by: DateOnly): string {
  const counts: Partial<Record<TaskKind, number>> = {};
  for (const t of tasks) {
    if (t.enabled && t.nextDueAt && isOnOrBefore(t.nextDueAt, by)) {
      counts[t.kind] = (counts[t.kind] ?? 0) + 1;
    }
  }
  const parts: string[] = [];
  if (counts.water) parts.push(`${counts.water} to water`);
  if (counts.fertilize) parts.push(`${counts.fertilize} to feed`);
  if (counts.repot) parts.push(`${counts.repot} to repot`);
  for (const k of ['mist', 'rotate', 'prune'] as TaskKind[]) {
    if (counts[k]) parts.push(`${counts[k]} to ${taskDef(k).actionLabel.toLowerCase()}`);
  }
  return parts.join(' · ');
}

/** Cancel and re-schedule daily reminders for the next two weeks. */
export async function rescheduleAll(settings: Settings, tasks: CareTask[]): Promise<void> {
  if (Platform.OS === 'web') return;
  await cancelAll();
  if (!settings.notificationsEnabled) return;
  const granted = await requestPermission();
  if (!granted) return;

  const today = todayISO();
  for (let i = 0; i < HORIZON_DAYS; i++) {
    const day = addDays(today, i);
    const body = summarize(tasks, day);
    if (!body) continue;
    const when = parseDateOnly(day);
    when.setHours(settings.reminderHour, 0, 0, 0);
    if (when.getTime() <= Date.now()) continue; // don't schedule in the past
    try {
      await Notifications.scheduleNotificationAsync({
        content: { title: '🌱 Sprout', body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      });
    } catch {
      // ignore individual failures
    }
  }
}
