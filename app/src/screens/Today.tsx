import type { ISODate } from '../types';
import { dayOf, update, useStore } from '../store';
import { dayScore, proteinOf, streak } from '../lib/stats';
import { weekdayMon } from '../lib/dates';
import { Card, Check, NumField, Ring } from '../components/ui';
import { Icon } from '../components/Icon';
import { haptic } from '../hooks';

export function Today({ today, go }: { today: ISODate; go: (tab: string) => void }) {
  const log = useStore(s => s.days[today]);
  const habits = useStore(s => s.habits);
  const supps = useStore(s => s.supplements);
  const goals = useStore(s => s.settings.goals);
  const plan = useStore(s => s.plan[weekdayMon(today)]);
  const days = useStore(s => s.days);

  const score = dayScore(log) ?? 0;
  const protein = proteinOf(log);
  const water = log?.waterMl ?? 0;
  const st = streak(days, today);
  const workout = log?.workout ? Object.values(log.workout.exercises) : [];
  const setsDone = workout.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);
  const setsTotal = plan.exercises.reduce((n, e) => n + (e.kind === 'activity' ? 1 : e.sets), 0);

  const toggle = (kind: 'habitsDone' | 'suppsDone', id: string) => {
    haptic();
    update(d => { const day = dayOf(d, today); day[kind][id] = !day[kind][id]; });
  };
  const addWater = (ml: number) => { haptic(); update(d => { const day = dayOf(d, today); day.waterMl = Math.max(0, Math.min(8000, day.waterMl + ml)); }); };
  const setBody = (k: 'weightKg' | 'waistCm' | 'sleepH', v: number | undefined) =>
    update(d => { const day = dayOf(d, today); day.body = { ...day.body, [k]: v }; });

  const byTime = <T extends { time: string }>(a: T[]) => [...a].sort((x, y) => x.time.localeCompare(y.time));
  const screen = log?.screenMins;

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="grid grid-cols-3 gap-2">
          <Ring value={score} label="Checklist" sub={`${Math.round(score * 100)}% done`} />
          <Ring value={protein / goals.proteinG} label="Protein" sub={`${protein}/${goals.proteinG} g`} color="#f59e0b" />
          <Ring value={water / goals.waterMl} label="Water" sub={`${(water / 1000).toFixed(1)}/${(goals.waterMl / 1000).toFixed(1)} L`} color="#06b6d4" />
        </div>
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-line">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium">
            <Icon name="flame" className={`w-4 h-4 ${st ? 'text-orange-500' : 'text-muted'}`} />
            {st ? `${st}-day streak` : 'Start a streak today'}
          </span>
          <button onClick={() => go('workout')} className="chip">
            <Icon name="workout" className="w-4 h-4" />{plan.name}{setsTotal ? ` · ${setsDone}/${setsTotal}` : ''}
          </button>
        </div>
      </div>

      <Card title="Daily habits" action={<button className="text-sm text-brand font-medium" onClick={() => go('settings')}>Edit</button>}>
        {habits.length === 0 && <p className="text-sm text-muted">No habits yet. Add some in Settings.</p>}
        <div className="divide-y divide-line">
          {byTime(habits).map(h => (
            <Check key={h.id} checked={!!log?.habitsDone[h.id]} onChange={() => toggle('habitsDone', h.id)} label={h.label} meta={h.time} />
          ))}
        </div>
      </Card>

      <Card title="Supplements" action={<button className="text-sm text-brand font-medium" onClick={() => go('settings')}>{supps.length ? 'Edit' : 'Add'}</button>}>
        {supps.length === 0
          ? <p className="text-sm text-muted">Add the supplements you take in Settings to tick them off here.</p>
          : <div className="divide-y divide-line">
              {byTime(supps).map(s => (
                <Check key={s.id} checked={!!log?.suppsDone[s.id]} onChange={() => toggle('suppsDone', s.id)} label={s.name} meta={s.time} />
              ))}
            </div>}
      </Card>

      <Card title="Water" action={<span className="text-sm text-muted tabular-nums">{water} / {goals.waterMl} ml</span>}>
        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mb-3">
          <div className="h-full bg-cyan-500 transition-[width] duration-500" style={{ width: `${Math.min(100, (water / goals.waterMl) * 100)}%` }} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[250, 500, 750].map(n => <button key={n} className="chip justify-center px-2" aria-label={`Add ${n} ml`} onClick={() => addWater(n)}>+{n}</button>)}
          <button className="chip justify-center px-2" aria-label="Remove 250 ml" onClick={() => addWater(-250)}>−250</button>
        </div>
      </Card>

      <Card title="Screen time" action={<span className="text-xs text-muted">Curfew {goals.curfew}</span>}>
        <div className="flex items-center gap-3">
          <NumField label="Screen time today in minutes" value={screen} min={0} max={1440} placeholder="0" className="w-24"
            onCommit={v => update(d => { dayOf(d, today).screenMins = v; })} />
          <span className="text-sm text-muted">of {goals.screenMins} min goal</span>
        </div>
        {screen !== undefined && (
          <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className={`h-full ${screen <= goals.screenMins ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${Math.min(100, (screen / goals.screenMins) * 100)}%` }} />
          </div>
        )}
        <p className="text-xs text-muted mt-2">Copy today's total from your phone's Screen Time or Digital Wellbeing.</p>
      </Card>

      <Card title="Body">
        <div className="grid grid-cols-3 gap-2">
          {([['weightKg', 'Weight', 'kg'], ['waistCm', 'Waist', 'cm'], ['sleepH', 'Sleep', 'h']] as const).map(([k, label, unit]) => (
            <label key={k} className="block">
              <span className="text-xs text-muted">{label} ({unit})</span>
              <NumField label={`${label} in ${unit}`} value={log?.body?.[k]} min={0} max={k === 'sleepH' ? 24 : 500} onCommit={v => setBody(k, v)} className="w-full mt-1" />
            </label>
          ))}
        </div>
      </Card>
    </div>
  );
}
