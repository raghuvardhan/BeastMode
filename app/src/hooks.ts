import { useEffect, useState } from 'react';
import { toISO } from './lib/dates';
import { flush } from './store';

/** Today's local date; rolls over at midnight and when the app is reopened. */
export function useToday(): string {
  const [today, setToday] = useState(() => toISO(new Date()));
  useEffect(() => {
    const check = () => setToday(t => (t === toISO(new Date()) ? t : toISO(new Date())));
    const id = setInterval(check, 30_000);
    const onVis = () => { if (document.visibilityState === 'visible') check(); else flush(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', check);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('focus', check); };
  }, []);
  return today;
}

/** Re-renders every `ms` while mounted (for live timers). */
export function useNow(ms = 250, active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return now;
}

export function haptic(pattern: number | number[] = 12) {
  try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
}
