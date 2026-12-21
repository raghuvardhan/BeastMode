import { useEffect } from 'react';
import type { AppState, ISODate } from '../types';
import { atClock } from './dates';
import { buildICS, type CalendarItem } from './ics';
import { getState, useStore } from '../store';

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window;
export const permission = (): NotificationPermission | 'unsupported' => (notificationsSupported() ? Notification.permission : 'unsupported');

export async function requestPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission === 'default') return Notification.requestPermission();
  return Notification.permission;
}

export async function notify(title: string, body: string, tag: string) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) { await reg.showNotification(title, { body, tag, icon: 'icon-192.png', badge: 'icon-192.png' }); return; }
  } catch { /* fall through */ }
  try { new Notification(title, { body, tag, icon: 'icon-192.png' }); } catch { /* ignore */ }
}

interface Item { id: string; title: string; body: string; time: string; isDone: (s: AppState) => boolean }

export function reminderItems(s: AppState, today: ISODate): Item[] {
  const day = () => getState().days[today];
  return [
    ...s.habits.map(h => ({ id: `h-${h.id}`, title: h.label, body: 'Habit reminder', time: h.time, isDone: () => !!day()?.habitsDone[h.id] })),
    ...s.supplements.map(p => ({ id: `s-${p.id}`, title: p.name, body: 'Supplement reminder', time: p.time, isDone: () => !!day()?.suppsDone[p.id] })),
    { id: 'curfew', title: 'Screen curfew', body: 'Time to put the phone away for the night.', time: s.settings.goals.curfew, isDone: () => false },
  ];
}

/**
 * Schedules today's remaining reminders while the app is open. Items already ticked are skipped,
 * and everything is rescheduled (never duplicated) when the lists or the day change.
 */
export function useReminders(today: ISODate) {
  const enabled = useStore(s => s.settings.reminders);
  const habits = useStore(s => s.habits);
  const supps = useStore(s => s.supplements);
  const curfew = useStore(s => s.settings.goals.curfew);
  useEffect(() => {
    if (!enabled || permission() !== 'granted') return;
    const now = Date.now();
    const timers = reminderItems(getState(), today).flatMap(it => {
      const at = atClock(today, it.time).getTime();
      if (at <= now) return [];
      return [setTimeout(() => { if (!it.isDone(getState())) void notify(it.title, it.body, it.id); }, at - now)];
    });
    return () => timers.forEach(clearTimeout);
  }, [enabled, habits, supps, curfew, today]);
}

/** Downloads a calendar file so the phone's own calendar can deliver reminders reliably. */
export function downloadCalendar(s: AppState, today: ISODate) {
  const items: CalendarItem[] = reminderItems(s, today).map(i => ({ id: i.id, title: i.title, time: i.time }));
  const blob = new Blob([buildICS(items, today)], { type: 'text/calendar' });
  saveBlob(blob, 'beastmode-reminders.ics');
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
