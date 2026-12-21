import type { DayLog, Exercise, ISODate, SetLog } from '../types';
import { daysBetween } from './dates';

export interface Session { date: ISODate; sets: SetLog[] }

/** All past logged sessions of an exercise (matched by name), newest first. */
export function history(days: Record<ISODate, DayLog>, name: string, before: ISODate): Session[] {
  const key = name.trim().toLowerCase();
  return Object.entries(days)
    .filter(([d]) => daysBetween(d, before) > 0)
    .flatMap(([date, log]) => Object.values(log.workout?.exercises ?? {})
      .filter(e => e.name.trim().toLowerCase() === key && e.sets.some(s => s.done))
      .map(e => ({ date, sets: e.sets.filter(s => s.done) })))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function summarise(sets: SetLog[], kind: Exercise['kind']): string {
  const unit = kind === 'timed' ? 's' : '';
  return sets.map(s => (s.weight ? `${s.weight}kg×${s.reps ?? '?'}${unit}` : `${s.reps ?? '?'}${unit}`)).join(', ');
}

/** Heaviest completed weight in a session (0 for bodyweight). */
export const topWeight = (sets: SetLog[]) => Math.max(0, ...sets.map(s => s.weight ?? 0));

/**
 * Double progression: once every planned set reached the top of the rep range,
 * add load (or reps for bodyweight work). Otherwise aim for one more rep.
 */
export function suggestion(ex: Exercise, last: Session | undefined, step: number): string | null {
  if (!last || ex.kind === 'interval' || ex.kind === 'activity') return null;
  const done = last.sets;
  if (done.length < ex.sets) return `Last time you finished ${done.length}/${ex.sets} sets. Aim to complete all of them.`;
  const hitTop = done.every(s => (s.reps ?? 0) >= ex.repMax);
  const w = topWeight(done);
  if (ex.kind === 'timed') return hitTop ? `You held ${ex.repMax}s on every set. Try ${ex.repMax + 10}s.` : null;
  if (hitTop && w > 0) return `You hit ${ex.repMax} reps on every set. Try ${round(w + step)}kg.`;
  if (hitTop) return `You hit ${ex.repMax} reps on every set. Add load or slow the tempo.`;
  return w > 0 ? `Stay at ${w}kg and aim for one more rep per set.` : 'Aim for one more rep per set.';
}

const round = (n: number) => Math.round(n * 4) / 4;
