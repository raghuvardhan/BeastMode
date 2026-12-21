import type { ISODate } from '../types';
import { addDays, fromISO } from '../lib/dates';

/** Simple line chart with dots; values are already in display units. */
export function LineChart({ points, unit = '', height = 140 }: { points: { label: string; value: number }[]; unit?: string; height?: number }) {
  if (points.length === 0) return <p className="text-sm text-muted py-6 text-center">Nothing logged yet.</p>;
  const W = 320, H = height, P = 26;
  const vals = points.map(p => p.value);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1) { lo -= 1; hi += 1; }
  const x = (i: number) => (points.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (points.length - 1));
  const y = (v: number) => H - 22 - ((v - lo) / (hi - lo)) * (H - 44);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto text-brand" role="img"
      aria-label={points.map(p => `${p.label}: ${p.value}${unit}`).join(', ')}>
      <path d={`${d} L${x(points.length - 1)},${H - 22} L${x(0)},${H - 22} Z`} className="fill-brand/10" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r={3.5} className="fill-white dark:fill-slate-900" stroke="currentColor" strokeWidth={2} />
          {(i === points.length - 1 || i === 0 || points.length <= 6) && (
            <text x={x(i)} y={y(p.value) - 9} textAnchor="middle" className="fill-current text-[10px] font-semibold">{p.value}{unit}</text>
          )}
          {(points.length <= 8 || i % Math.ceil(points.length / 6) === 0 || i === points.length - 1) && (
            <text x={x(i)} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[9px]">{p.label}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function Bars({ items }: { items: { label: string; value: number | null }[] }) {
  return (
    <div className="flex items-end gap-1.5 h-28" role="img" aria-label={items.map(i => `${i.label}: ${i.value === null ? 'no data' : Math.round(i.value * 100) + '%'}`).join(', ')}>
      {items.map((it, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
          <span className="text-[9px] text-muted tabular-nums">{it.value === null ? '' : Math.round(it.value * 100)}</span>
          <div className="w-full rounded-md bg-brand/85 min-h-[3px] transition-[height] duration-500" style={{ height: `${(it.value ?? 0) * 80}%`, opacity: it.value === null ? 0.2 : 1 }} />
          <span className="text-[9px] text-muted">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

/** GitHub-style grid of the last `weeks` weeks, Monday at the top. */
export function Heatmap({ today, weeks, score }: { today: ISODate; weeks: number; score: (d: ISODate) => number | null }) {
  const todayIdx = (fromISO(today).getDay() + 6) % 7;
  const start = addDays(today, -todayIdx - 7 * (weeks - 1));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, r) => addDays(start, w * 7 + r)));
  const shade = (v: number | null, future: boolean) =>
    future ? 'bg-transparent' : v === null ? 'bg-slate-200/60 dark:bg-slate-800' :
    v >= 0.8 ? 'bg-brand' : v >= 0.5 ? 'bg-brand/60' : v > 0 ? 'bg-brand/30' : 'bg-slate-200 dark:bg-slate-800';
  return (
    <div>
      <div className="flex gap-[3px]" role="img" aria-label="Daily adherence over the last weeks">
        {cols.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px] flex-1">
            {col.map(d => {
              const future = d > today;
              return <div key={d} title={d} className={`aspect-square rounded-[3px] ${shade(future ? null : score(d), future)} ${d === today ? 'ring-1 ring-brand ring-offset-1 ring-offset-transparent' : ''}`} />;
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 mt-2 text-[10px] text-muted">
        Less <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 dark:bg-slate-800" /><span className="w-2.5 h-2.5 rounded-sm bg-brand/30" /><span className="w-2.5 h-2.5 rounded-sm bg-brand/60" /><span className="w-2.5 h-2.5 rounded-sm bg-brand" /> More
      </div>
    </div>
  );
}
