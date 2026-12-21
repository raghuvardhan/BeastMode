import { useCallback, useState } from 'react';
import type { Exercise, ExerciseLog, ISODate, SetLog } from '../types';
import { dayOf, getState, update, useStore } from '../store';
import { WEEKDAYS, weekdayMon } from '../lib/dates';
import { history, suggestion, summarise } from '../lib/overload';
import { formVideoUrl } from '../defaults';
import { Card, Check, NumField } from '../components/ui';
import { Icon } from '../components/Icon';
import { IntervalTimer, startRest } from '../components/timers';
import { haptic } from '../hooks';

function target(e: Exercise): string {
  if (e.kind === 'activity') return e.target ?? '';
  if (e.kind === 'interval') return `${e.sets} rounds · ${e.work}s hard / ${e.recover}s easy`;
  const range = e.repMin === e.repMax ? `${e.repMax}` : `${e.repMin}–${e.repMax}`;
  return `${e.sets} × ${range}${e.kind === 'timed' ? 's' : ' reps'}${e.rest ? ` · rest ${e.rest}s` : ''}`;
}

export function Workout({ today }: { today: ISODate }) {
  const [weekday, setWeekday] = useState(weekdayMon(today));
  const plan = useStore(s => s.plan[weekday]);
  const log = useStore(s => s.days[today]?.workout);
  const isToday = weekday === weekdayMon(today);

  const total = plan.exercises.reduce((n, e) => n + (e.kind === 'activity' ? 1 : e.sets), 0);
  const done = Object.values(log?.exercises ?? {}).reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1" role="tablist" aria-label="Plan day">
        {WEEKDAYS.map((d, i) => (
          <button key={d} role="tab" aria-selected={weekday === i} onClick={() => setWeekday(i)}
            className={`px-3.5 h-9 rounded-full text-sm font-medium shrink-0 transition-colors ${weekday === i ? 'bg-brand text-white' : 'bg-white dark:bg-slate-900 border border-line'} ${i === weekdayMon(today) && weekday !== i ? 'text-brand' : ''}`}>
            {d}
          </button>
        ))}
      </div>

      <div className="card p-4 flex items-center justify-between">
        <div>
          <div className="text-xs text-muted">{isToday ? "Today's session" : `${WEEKDAYS[weekday]} plan`}</div>
          <div className="text-lg font-bold">{plan.name}</div>
          {!isToday && <div className="text-xs text-muted mt-0.5">Sets you tick are logged to today.</div>}
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold tabular-nums">{done}<span className="text-muted text-base">/{total}</span></div>
          <div className="text-xs text-muted">sets done</div>
        </div>
      </div>

      {plan.exercises.length === 0 && <p className="text-sm text-muted text-center py-6">Rest day. Edit the plan in Settings to add exercises.</p>}
      {plan.exercises.map(e => <ExerciseCard key={e.id} ex={e} planName={plan.name} today={today} log={log?.exercises[e.id]} />)}
    </div>
  );
}

function ExerciseCard({ ex, planName, today, log }: { ex: Exercise; planName: string; today: ISODate; log?: ExerciseLog }) {
  const step = useStore(s => s.settings.loadStep);
  const days = useStore(s => s.days);
  const last = history(days, ex.name, today)[0];
  const tip = suggestion(ex, last, step);
  const sets: SetLog[] = Array.from({ length: ex.kind === 'activity' ? 1 : ex.sets }, (_, i) => log?.sets[i] ?? { done: false });

  const write = (fn: (sets: SetLog[]) => void) => update(d => {
    const day = dayOf(d, today);
    day.workout ??= { planName, exercises: {} };
    day.workout.planName = planName;
    const e = (day.workout.exercises[ex.id] ??= { name: ex.name, kind: ex.kind, sets: [] });
    for (let i = 0; i < sets.length; i++) e.sets[i] ??= { done: false };
    e.sets.length = sets.length;
    fn(e.sets);
  });

  const setField = (i: number, k: 'weight' | 'reps', v: number | undefined) => write(s => { s[i] = { ...s[i], [k]: v }; });

  const tick = (i: number) => {
    haptic();
    const wasDone = sets[i].done;
    write(s => {
      const cur = s[i];
      // An empty field takes the value shown as its hint.
      s[i] = {
        weight: cur.weight ?? hints[i]?.w,
        reps: cur.reps ?? (ex.kind === 'strength' || ex.kind === 'timed' ? hints[i]?.r : undefined),
        done: !wasDone,
      };
    });
    if (!wasDone && ex.rest > 0 && i < sets.length - 1) startRest(ex.rest, `${ex.name} · next set ${i + 2}`);
    if (!wasDone && ex.rest > 0 && i === sets.length - 1) startRest(ex.rest, `${ex.name} done`);
  };

  const finishIntervals = useCallback(() => {
    update(d => {
      const day = dayOf(d, today);
      day.workout ??= { planName, exercises: {} };
      const ex2 = getState().plan.flatMap(p => p.exercises).find(x => x.id === ex.id) ?? ex;
      day.workout.exercises[ex.id] = { name: ex2.name, kind: ex2.kind, sets: Array.from({ length: ex2.sets }, () => ({ done: true, reps: ex2.work })) };
    });
  }, [ex, planName, today]);

  // Placeholder for each set: this session's previous set, else the same set last time; carried down the list.
  const hints = sets.reduce<{ w?: number; r: number }[]>((acc, cur, i) => {
    const above = acc[i - 1];
    const lastSet = last?.sets[i] ?? last?.sets[last.sets.length - 1];
    acc.push({
      w: (i > 0 ? sets[i - 1].weight : undefined) ?? above?.w ?? lastSet?.weight ?? cur.weight,
      r: (i > 0 ? sets[i - 1].reps : undefined) ?? above?.r ?? lastSet?.reps ?? ex.repMax,
    });
    return acc;
  }, []);

  const allDone = sets.every(s => s.done);
  const isLift = ex.kind === 'strength' || ex.kind === 'timed';

  return (
    <Card className={allDone ? 'ring-1 ring-emerald-500/40' : ''}
      title={<span className="flex items-center gap-2">{allDone && <Icon name="check" className="w-4 h-4 text-emerald-500" />}{ex.name}</span>}
      action={<a className="chip" href={formVideoUrl(ex.name)} target="_blank" rel="noreferrer" aria-label={`Form videos for ${ex.name}`}><Icon name="video" className="w-4 h-4" />Form</a>}>
      <div className="-mt-2 mb-2 text-sm text-muted">{target(ex)}{ex.load ? ` · ${ex.load}` : ''}</div>
      {last && isLift && (
        <div className="text-xs rounded-xl bg-slate-100 dark:bg-slate-800/60 px-3 py-2 mb-2">
          <span className="text-muted">Last time ({last.date.slice(5)}):</span> <span className="font-medium tabular-nums">{summarise(last.sets, ex.kind)}</span>
          {tip && <div className="mt-1 text-brand font-medium flex items-start gap-1"><Icon name="up" className="w-3.5 h-3.5 mt-0.5 shrink-0" />{tip}</div>}
        </div>
      )}

      {ex.kind === 'interval' && (
        <>
          <IntervalTimer work={ex.work ?? 20} recover={ex.recover ?? 40} rounds={ex.sets} onFinish={finishIntervals} />
          <Check checked={allDone} onChange={() => (allDone ? write(s => s.forEach((x, i) => { s[i] = { ...x, done: false }; })) : finishIntervals())} label="Mark complete" />
        </>
      )}

      {ex.kind === 'activity' && <Check checked={sets[0].done} onChange={() => tick(0)} label={ex.target ? `Done: ${ex.target}` : 'Done'} />}

      {isLift && (
        <div className="space-y-2">
          <div className="grid grid-cols-[2.5rem_1fr_1fr_2.75rem] gap-2 text-[11px] text-muted px-1">
            <span>Set</span><span>{ex.kind === 'timed' ? 'Weight' : 'kg'}</span><span>{ex.kind === 'timed' ? 'Seconds' : 'Reps'}</span><span />
          </div>
          {sets.map((s, i) => {
            const { w: hintW, r: hintR } = hints[i];
            return (
              <div key={i} className={`grid grid-cols-[2.5rem_1fr_1fr_2.75rem] gap-2 items-center rounded-xl ${s.done ? 'bg-emerald-500/10' : ''}`}>
                <span className="text-sm font-semibold text-center tabular-nums">{i + 1}</span>
                <NumField label={`Set ${i + 1} weight`} value={s.weight} min={0} max={1000} placeholder={hintW !== undefined ? String(hintW) : ex.load ? '—' : 'kg'} className="w-full"
                  onCommit={v => setField(i, 'weight', v)} />
                <NumField label={`Set ${i + 1} ${ex.kind === 'timed' ? 'seconds' : 'reps'}`} value={s.reps} min={0} max={1000} placeholder={String(hintR)} className="w-full"
                  onCommit={v => setField(i, 'reps', v)} />
                <button type="button" aria-label={`Set ${i + 1} ${s.done ? 'done' : 'not done'}`} aria-pressed={s.done} onClick={() => tick(i)}
                  className={`h-10 rounded-xl grid place-items-center transition-colors ${s.done ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-muted'}`}>
                  <Icon name="check" className="w-5 h-5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
