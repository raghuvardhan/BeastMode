import type { DayLog, ISODate } from '../types';
import { addDays, daysBetween, weekdayMon } from './dates';

/** A day "counts" towards a streak once this share of its checklist is done. */
export const STREAK_THRESHOLD = 0.8;

/** Share of the day's own habits + supplements that were ticked (0..1), or null if it had none. */
export function dayScore(log: DayLog | undefined): number | null {
  if (!log) return null;
  const total = log.habits.length + log.supps.length;
  if (!total) return null;
  const done = log.habits.filter(h => log.habitsDone[h.id]).length + log.supps.filter(s => log.suppsDone[s.id]).length;
  return done / total;
}

/**
 * Average daily adherence over the last `n` days ending `today`, starting no earlier than `firstDay`.
 * Days with no log count as 0, so skipping the app can't inflate the number.
 */
export function adherence(days: Record<ISODate, DayLog>, today: ISODate, n: number, firstDay: ISODate): number {
  const span = Math.min(n, daysBetween(firstDay, today) + 1);
  if (span <= 0) return 0;
  let sum = 0, counted = 0;
  for (let i = 0; i < span; i++) {
    const d = addDays(today, -i);
    const sc = dayScore(days[d]);
    if (sc === null && days[d]) continue; // a day that had nothing to track
    sum += sc ?? 0;
    counted++;
  }
  return counted ? sum / counted : 0;
}

/** Consecutive days meeting the threshold, ending today (if already met) or yesterday. */
export function streak(days: Record<ISODate, DayLog>, today: ISODate): number {
  const met = (d: ISODate) => (dayScore(days[d]) ?? 0) >= STREAK_THRESHOLD;
  let start = met(today) ? today : addDays(today, -1);
  let count = 0;
  while (met(start)) { count++; start = addDays(start, -1); }
  return count;
}

export function bestStreak(days: Record<ISODate, DayLog>, firstDay: ISODate, today: ISODate): number {
  let best = 0, run = 0;
  for (let d = firstDay; daysBetween(d, today) >= 0; d = addDays(d, 1)) {
    if ((dayScore(days[d]) ?? 0) >= STREAK_THRESHOLD) { run++; best = Math.max(best, run); } else run = 0;
  }
  return best;
}

/** Average adherence per Monday-starting week, oldest first. */
export function weeklyAdherence(days: Record<ISODate, DayLog>, today: ISODate, weeks: number, firstDay: ISODate) {
  const monday = addDays(today, -weekdayMon(today));
  const out: { weekStart: ISODate; value: number | null }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const start = addDays(monday, -7 * w);
    let sum = 0, n = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      if (daysBetween(d, today) < 0 || daysBetween(firstDay, d) < 0) continue;
      sum += dayScore(days[d]) ?? 0; n++;
    }
    out.push({ weekStart: start, value: n ? sum / n : null });
  }
  return out;
}

export const proteinOf = (log?: DayLog) => (log?.meals ?? []).reduce((s, m) => s + (Number.isFinite(m.protein) ? m.protein : 0), 0);
