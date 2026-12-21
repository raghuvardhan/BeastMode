import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { haptic, useNow } from '../hooks';
import { beep } from '../lib/sound';
import { Icon } from './Icon';

// ---------- Rest timer: one shared countdown, started when a set is ticked ----------
interface Rest { endAt: number; total: number; label: string }
let rest: Rest | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach(s => s());

export function startRest(seconds: number, label: string) {
  if (seconds <= 0) return;
  rest = { endAt: Date.now() + seconds * 1000, total: seconds, label };
  emit();
}
export function stopRest() { rest = null; emit(); }
function addRest(sec: number) { if (rest) { rest = { ...rest, endAt: rest.endAt + sec * 1000, total: rest.total + sec }; emit(); } }

export function RestBar() {
  const r = useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => rest);
  const now = useNow(250, !!r);
  const left = r ? Math.max(0, Math.ceil((r.endAt - now) / 1000)) : 0;
  const fired = useRef<number | null>(null);
  useEffect(() => {
    if (r && left === 0 && fired.current !== r.endAt) {
      fired.current = r.endAt;
      haptic([120, 80, 120]); beep(988); setTimeout(() => beep(1318), 180);
      const t = setTimeout(stopRest, 4000);
      return () => clearTimeout(t);
    }
  }, [r, left]);
  if (!r) return null;
  const pct = 1 - left / r.total;
  return (
    <div className="fixed inset-x-0 z-40 px-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-md card overflow-hidden shadow-lg" role="timer" aria-live="polite">
        <div className="h-1 bg-brand transition-[width] duration-200" style={{ width: `${pct * 100}%` }} />
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="flex-1 min-w-0">
            <div className="text-[11px] text-muted truncate">Rest · {r.label}</div>
            <div className="text-xl font-bold tabular-nums">{left === 0 ? 'Go!' : fmt(left)}</div>
          </div>
          <button className="chip" onClick={() => addRest(15)}>+15s</button>
          <button className="chip" onClick={stopRest}>Skip</button>
        </div>
      </div>
    </div>
  );
}

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ---------- Interval timer for HIIT blocks ----------
export function IntervalTimer({ work, recover, rounds, onFinish }: { work: number; recover: number; rounds: number; onFinish: () => void }) {
  const [startAt, setStartAt] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const running = startAt !== null && pausedAt === null;
  const now = useNow(200, running);
  const cycle = work + recover, total = cycle * rounds;
  const elapsed = startAt === null ? 0 : ((pausedAt ?? now) - startAt - offset) / 1000;
  const done = elapsed >= total;
  const t = Math.min(elapsed, total);
  const round = Math.min(rounds, Math.floor(t / cycle) + 1);
  const inCycle = t - (round - 1) * cycle;
  const isWork = inCycle < work;
  const left = Math.ceil(isWork ? work - inCycle : cycle - inCycle);
  const phaseKey = done ? 'done' : `${round}-${isWork}`;
  const last = useRef(phaseKey);

  useEffect(() => {
    if (startAt === null || last.current === phaseKey) return;
    last.current = phaseKey;
    if (done) { haptic([200, 100, 200]); beep(660); setTimeout(() => beep(990), 200); onFinish(); }
    else { haptic(isWork ? [80, 60, 80] : 60); beep(isWork ? 1046 : 523); }
  }, [phaseKey, done, isWork, startAt, onFinish]);

  const start = () => {
    if (startAt === null || done) { setStartAt(Date.now()); setOffset(0); setPausedAt(null); last.current = '1-true'; beep(1046); return; }
    if (pausedAt !== null) { setOffset(o => o + Date.now() - pausedAt); setPausedAt(null); } else setPausedAt(Date.now());
  };
  const reset = () => { setStartAt(null); setPausedAt(null); setOffset(0); };

  return (
    <div className={`rounded-2xl p-3 mt-2 ${startAt === null || done ? 'bg-slate-100 dark:bg-slate-800/60' : isWork ? 'bg-rose-500/15' : 'bg-emerald-500/15'}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-muted">{startAt === null ? `${rounds} rounds · ${work}s work / ${recover}s easy` : done ? 'Finished' : `Round ${round}/${rounds} · ${isWork ? 'WORK' : 'Easy'}`}</div>
          <div className="text-3xl font-bold tabular-nums">{startAt === null ? fmt(total) : done ? 'Done' : fmt(left)}</div>
        </div>
        <div className="flex gap-2">
          <button className="chip" onClick={start} aria-label={running ? 'Pause' : 'Start'}>
            <Icon name={running ? 'pause' : 'play'} className="w-4 h-4" />{running ? 'Pause' : startAt === null || done ? 'Start' : 'Resume'}
          </button>
          {startAt !== null && <button className="chip" onClick={reset} aria-label="Reset"><Icon name="reset" className="w-4 h-4" /></button>}
        </div>
      </div>
    </div>
  );
}
