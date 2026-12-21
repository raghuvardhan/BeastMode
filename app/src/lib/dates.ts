import type { ClockTime, ISODate } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date (not UTC), so the day changes at local midnight. */
export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Whole days from a to b (b - a), safe across daylight-saving changes. */
export function daysBetween(a: ISODate, b: ISODate): number {
  const ua = Date.UTC(...(a.split('-').map(Number) as [number, number, number]));
  const ub = Date.UTC(...(b.split('-').map(Number) as [number, number, number]));
  return Math.round((ub - ua) / 86_400_000);
}

/** Monday = 0 … Sunday = 6 */
export function weekdayMon(iso: ISODate): number {
  return (fromISO(iso).getDay() + 6) % 7;
}

export function nowClock(d = new Date()): ClockTime {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isClock(v: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

/** Date object for a clock time on a given local day. */
export function atClock(iso: ISODate, time: ClockTime): Date {
  const d = fromISO(iso);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function prettyDate(iso: ISODate): string {
  return fromISO(iso).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}
