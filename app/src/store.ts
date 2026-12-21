import { useSyncExternalStore } from 'react';
import { get, set } from 'idb-keyval';
import type { AppState, DayLog, ISODate } from './types';
import { initialState } from './defaults';
import { toISO } from './lib/dates';

const KEY = 'beastmode:state';
let state: AppState = initialState(toISO(new Date()));
let loaded = false;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function emit() { listeners.forEach(l => l()); }

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { void set(KEY, state).catch(() => {}); }, 250);
}

/** Write any pending change immediately (e.g. when the app is backgrounded). */
export function flush() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = undefined; void set(KEY, state).catch(() => {}); }
}

export async function load(): Promise<void> {
  try {
    const saved = await get<AppState>(KEY);
    if (saved && saved.version === 2) state = saved;
  } catch { /* storage unavailable: run with defaults */ }
  loaded = true;
  emit();
  // Ask the browser not to evict our data (helps on iOS / low storage).
  try { await navigator.storage?.persist?.(); } catch { /* ignore */ }
}

export const isLoaded = () => loaded;
export const getState = () => state;

/** Apply a change to a copy of the state, then save. */
export function update(mutate: (draft: AppState) => void) {
  const draft = structuredClone(state);
  mutate(draft);
  state = draft;
  emit();
  persist();
}

export function useStore<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb); },
    () => select(state),
  );
}

export function useLoaded(): boolean {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => loaded);
}

/** A fresh log for a day, snapshotting the current checklist. */
export function newDay(s: AppState): DayLog {
  return {
    habits: s.habits.map(h => ({ id: h.id, label: h.label })),
    supps: s.supplements.map(p => ({ id: p.id, name: p.name })),
    habitsDone: {},
    suppsDone: {},
    meals: [],
    waterMl: 0,
  };
}

/** Get (creating if needed) the log for a date inside an update. */
export function dayOf(draft: AppState, date: ISODate): DayLog {
  return (draft.days[date] ??= newDay(draft));
}

/** Keep today's snapshot in step with checklist edits; past days stay as they were. */
export function syncChecklist(draft: AppState, today: ISODate) {
  const d = draft.days[today];
  if (!d) return;
  d.habits = draft.habits.map(h => ({ id: h.id, label: h.label }));
  d.supps = draft.supplements.map(p => ({ id: p.id, name: p.name }));
}

// ---------- Backup ----------

export function exportJSON(): string {
  return JSON.stringify({ app: 'beastmode', exportedAt: new Date().toISOString(), state }, null, 2);
}

export function importJSON(text: string): string | null {
  try {
    const parsed = JSON.parse(text);
    const s: AppState | undefined = parsed?.state ?? parsed;
    if (!s || s.version !== 2 || typeof s.days !== 'object' || !Array.isArray(s.habits) || !Array.isArray(s.plan)) {
      return "That file isn't a BeastMode backup.";
    }
    state = s;
    emit();
    flush();
    void set(KEY, state);
    return null;
  } catch {
    return "Couldn't read that file.";
  }
}

export function resetAll(today: ISODate) {
  state = initialState(today);
  emit();
  void set(KEY, state);
}
