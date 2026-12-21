import { useMemo, useState } from 'react';
import type { ISODate, Meal } from '../types';
import { dayOf, update, useStore } from '../store';
import { addDays } from '../lib/dates';
import { proteinOf } from '../lib/stats';
import { toNum } from '../lib/num';
import { uid } from '../lib/id';
import { Card, IconButton, NumField, TextField } from '../components/ui';
import { Icon } from '../components/Icon';
import { haptic } from '../hooks';

export function Food({ today, go }: { today: ISODate; go: (t: string) => void }) {
  const log = useStore(s => s.days[today]);
  const days = useStore(s => s.days);
  const goal = useStore(s => s.settings.goals.proteinG);
  const [name, setName] = useState('');
  const [grams, setGrams] = useState('');
  const meals = log?.meals ?? [];
  const protein = proteinOf(log);
  const yesterday = days[addDays(today, -1)]?.meals ?? [];

  // Meals you log often, for one-tap adding.
  const recent = useMemo(() => {
    const seen = new Map<string, Meal>();
    for (let i = 1; i <= 21; i++) for (const m of days[addDays(today, -i)]?.meals ?? []) {
      const k = m.name.trim().toLowerCase();
      if (k && !seen.has(k)) seen.set(k, m);
    }
    return [...seen.values()].slice(0, 8);
  }, [days, today]);

  const add = (m: Omit<Meal, 'id'>) => { haptic(); update(d => { dayOf(d, today).meals.push({ ...m, id: uid() }); }); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const g = toNum(grams);
    if (!name.trim() && g === undefined) return;
    add({ name: name.trim() || 'Meal', protein: Math.max(0, Math.min(300, g ?? 0)) });
    setName(''); setGrams('');
  };
  const edit = (id: string, patch: Partial<Meal>) => update(d => { const m = dayOf(d, today).meals.find(x => x.id === id); if (m) Object.assign(m, patch); });
  const remove = (id: string) => update(d => { const day = dayOf(d, today); day.meals = day.meals.filter(m => m.id !== id); });

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-xs text-muted">Protein today</div>
            <div className="text-3xl font-bold tabular-nums">{protein}<span className="text-base text-muted"> / {goal} g</span></div>
          </div>
          <button className="text-sm text-brand font-medium" onClick={() => go('settings')}>Change goal</button>
        </div>
        <div className="mt-3 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full bg-amber-500 transition-[width] duration-500" style={{ width: `${Math.min(100, (protein / goal) * 100)}%` }} />
        </div>
        <p className="text-xs text-muted mt-2">{protein >= goal ? 'Goal reached.' : `${goal - protein} g to go.`}</p>
      </div>

      <Card title="Add a meal">
        <form onSubmit={submit} className="flex gap-2">
          <TextField label="Meal name" value={name} onChange={setName} placeholder="e.g. Chicken & rice" className="flex-1" />
          <input aria-label="Protein grams" inputMode="decimal" value={grams} onChange={e => setGrams(e.target.value)} placeholder="g" className="field w-20 tabular-nums" />
          <button type="submit" aria-label="Add meal" className="grid place-items-center w-11 h-11 rounded-xl bg-brand text-white shrink-0"><Icon name="plus" /></button>
        </form>
        {recent.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {recent.map(m => <button key={m.id} className="chip" onClick={() => add({ name: m.name, protein: m.protein })}>+ {m.name} · {m.protein}g</button>)}
          </div>
        )}
        {meals.length === 0 && yesterday.length > 0 && (
          <button className="mt-3 text-sm text-brand font-medium" onClick={() => yesterday.forEach(m => add({ name: m.name, protein: m.protein }))}>Copy yesterday's {yesterday.length} meals</button>
        )}
      </Card>

      <Card title="Today's meals" action={<span className="text-xs text-muted">{meals.length} logged</span>}>
        {meals.length === 0 && <p className="text-sm text-muted">Nothing logged yet.</p>}
        <div className="space-y-2">
          {meals.map(m => (
            <div key={m.id} className="flex items-center gap-2">
              <TextField label="Meal name" value={m.name} onChange={v => edit(m.id, { name: v })} className="flex-1" />
              <NumField label={`${m.name} protein grams`} value={m.protein} min={0} max={300} className="w-20" onCommit={v => edit(m.id, { protein: v ?? 0 })} />
              <IconButton icon="trash" label={`Delete ${m.name}`} onClick={() => remove(m.id)} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
