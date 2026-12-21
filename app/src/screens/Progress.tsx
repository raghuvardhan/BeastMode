import { useMemo, useState } from 'react';
import type { ISODate } from '../types';
import { useStore } from '../store';
import { addDays, daysBetween, fromISO, weekdayMon } from '../lib/dates';
import { adherence, bestStreak, dayScore, proteinOf, streak, weeklyAdherence } from '../lib/stats';
import { history, topWeight } from '../lib/overload';
import { Card, Stat } from '../components/ui';
import { Bars, Heatmap, LineChart } from '../components/charts';

const short = (iso: ISODate) => fromISO(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const pct = (v: number) => `${Math.round(v * 100)}%`;

export function Progress({ today }: { today: ISODate }) {
  const days = useStore(s => s.days);
  const firstDay = useStore(s => s.firstDay);
  const goal = useStore(s => s.settings.goals.proteinG);

  const lifts = useMemo(() => {
    const names = new Map<string, number>();
    for (const log of Object.values(days)) for (const e of Object.values(log.workout?.exercises ?? {}))
      if ((e.kind === 'strength' || e.kind === 'timed') && e.sets.some(s => s.done)) names.set(e.name, (names.get(e.name) ?? 0) + 1);
    return [...names.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  }, [days]);
  const [lift, setLift] = useState<string>('');
  const chosen = lift || lifts[0] || '';

  const liftPoints = useMemo(() => {
    if (!chosen) return [];
    const sessions = history(days, chosen, addDays(today, 1)).reverse().slice(-12);
    const usesWeight = sessions.some(s => topWeight(s.sets) > 0);
    return sessions.map(s => ({ label: short(s.date), value: usesWeight ? topWeight(s.sets) : Math.max(0, ...s.sets.map(x => x.reps ?? 0)) }));
  }, [days, chosen, today]);
  const liftUnit = useMemo(() => (chosen && history(days, chosen, addDays(today, 1)).some(s => topWeight(s.sets) > 0) ? 'kg' : ''), [days, chosen, today]);

  const weight = Object.entries(days).filter(([, l]) => l.body?.weightKg).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-14)
    .map(([d, l]) => ({ label: short(d), value: l.body!.weightKg! }));

  const monday = addDays(today, -weekdayMon(today));
  let workoutsThisWeek = 0, protein7 = 0, proteinDays = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i);
    if (daysBetween(d, today) >= 0 && Object.values(days[d]?.workout?.exercises ?? {}).some(e => e.sets.some(s => s.done))) workoutsThisWeek++;
    const p = proteinOf(days[addDays(today, -i)]);
    if (p > 0) { protein7 += p; proteinDays++; }
  }

  const weeks = weeklyAdherence(days, today, 8, firstDay).map(w => ({ label: short(w.weekStart).split(' ')[0], value: w.value }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat value={streak(days, today)} label="Day streak" />
        <Stat value={bestStreak(days, firstDay, today)} label="Best streak" />
        <Stat value={workoutsThisWeek} label="Workouts this week" />
        <Stat value={pct(adherence(days, today, 7, firstDay))} label="7-day adherence" />
        <Stat value={pct(adherence(days, today, 30, firstDay))} label="30-day" />
        <Stat value={pct(adherence(days, today, 90, firstDay))} label="90-day" />
      </div>
      <p className="text-xs text-muted px-1">Adherence counts every day since you started, including days you didn't open the app. A day joins your streak at 80% of its checklist.</p>

      <Card title="Last 13 weeks"><Heatmap today={today} weeks={13} score={d => (daysBetween(firstDay, d) < 0 ? null : dayScore(days[d]) ?? 0)} /></Card>

      <Card title="Weekly adherence"><Bars items={weeks} /></Card>

      <Card title="Strength progress" action={lifts.length > 0 && (
        <select aria-label="Exercise" value={chosen} onChange={e => setLift(e.target.value)} className="field h-9 text-sm max-w-[11rem]">
          {lifts.map(n => <option key={n}>{n}</option>)}
        </select>
      )}>
        {lifts.length === 0 ? <p className="text-sm text-muted py-4 text-center">Log weights in Workout to see your lifts climb.</p>
          : <><LineChart points={liftPoints} unit={liftUnit} /><p className="text-xs text-muted mt-1">{liftUnit ? 'Heaviest set' : 'Best set (reps or seconds)'} per session.</p></>}
      </Card>

      <Card title="Body weight"><LineChart points={weight} unit="" /></Card>

      <Card title="Protein">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tabular-nums">{proteinDays ? Math.round(protein7 / proteinDays) : 0} g</span>
          <span className="text-sm text-muted">average on logged days this past week · goal {goal} g</span>
        </div>
      </Card>
    </div>
  );
}
