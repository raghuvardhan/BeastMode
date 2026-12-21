import { useRef, useState } from 'react';
import type { Exercise, ExerciseKind, Goals, ISODate, Theme } from '../types';
import { exportJSON, getState, importJSON, resetAll, syncChecklist, update, useStore } from '../store';
import { WEEKDAYS, nowClock, weekdayMon } from '../lib/dates';
import { uid } from '../lib/id';
import { defaultPlan } from '../defaults';
import { downloadCalendar, notify, permission, requestPermission, saveBlob } from '../lib/reminders';
import { Card, IconButton, NumField, TextField, TimeField, Toggle } from '../components/ui';
import { Icon } from '../components/Icon';

export function Settings({ today }: { today: ISODate }) {
  return (
    <div className="space-y-4">
      <Goals />
      <Reminders today={today} />
      <ChecklistEditor kind="habits" today={today} />
      <ChecklistEditor kind="supplements" today={today} />
      <PlanEditor today={today} />
      <Appearance />
      <Backup today={today} />
      <p className="text-center text-xs text-muted pb-2">BeastMode 2.0 · Your data stays on this device.</p>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0"><div className="text-sm font-medium">{label}</div>{hint && <div className="text-xs text-muted">{hint}</div>}</div>
      {children}
    </div>
  );
}

function Goals() {
  const g = useStore(s => s.settings.goals);
  const step = useStore(s => s.settings.loadStep);
  const set = <K extends keyof Goals>(k: K, v: Goals[K] | undefined) => { if (v !== undefined) update(d => { d.settings.goals[k] = v; }); };
  return (
    <Card title="Goals">
      <div className="divide-y divide-line">
        <Row label="Protein" hint="grams per day"><NumField label="Protein goal grams" value={g.proteinG} min={20} max={400} className="w-24" onCommit={v => set('proteinG', v)} /></Row>
        <Row label="Water" hint="ml per day"><NumField label="Water goal ml" value={g.waterMl} min={500} max={8000} className="w-24" onCommit={v => set('waterMl', v)} /></Row>
        <Row label="Screen time" hint="minutes per day"><NumField label="Screen time goal minutes" value={g.screenMins} min={5} max={1440} className="w-24" onCommit={v => set('screenMins', v)} /></Row>
        <Row label="Screen curfew" hint="phone away from"><TimeField label="Screen curfew" value={g.curfew} onChange={v => set('curfew', v)} /></Row>
        <Row label="Load increase" hint="kg added when you progress a lift"><NumField label="Load increase kg" value={step} min={0.5} max={20} className="w-24" onCommit={v => v !== undefined && update(d => { d.settings.loadStep = v; })} /></Row>
      </div>
    </Card>
  );
}

function Reminders({ today }: { today: ISODate }) {
  const on = useStore(s => s.settings.reminders);
  const [perm, setPerm] = useState(permission());
  const toggle = async (v: boolean) => {
    if (v) setPerm(await requestPermission());
    update(d => { d.settings.reminders = v; });
  };
  const isIOS = /iPhone|iPad/.test(navigator.userAgent);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches;
  return (
    <Card title={<span className="flex items-center gap-2"><Icon name="bell" className="w-4 h-4" />Reminders</span>}>
      <Row label="In-app reminders" hint="While BeastMode is open; skips anything already ticked">
        <Toggle label="In-app reminders" checked={on} onChange={toggle} />
      </Row>
      {on && perm === 'denied' && <p className="text-xs text-rose-600 dark:text-rose-400">Notifications are blocked. Allow them for this site in your browser settings.</p>}
      {on && perm === 'unsupported' && <p className="text-xs text-muted">{isIOS && !standalone ? 'On iPhone, add BeastMode to your Home Screen first, then turn this on.' : "This browser can't show notifications."}</p>}
      {on && perm === 'granted' && <button className="chip mt-1" onClick={() => void notify('BeastMode', 'Reminders are working.', 'test')}>Send a test</button>}
      <div className="mt-3 pt-3 border-t border-line">
        <div className="text-sm font-medium">Reminders that always arrive</div>
        <p className="text-xs text-muted mt-0.5 mb-2">Browsers can't wake a closed web app. Add your habits, supplements and curfew to your phone's calendar as daily events with alerts.</p>
        <button className="chip" onClick={() => downloadCalendar(getState(), today)}><Icon name="calendar" className="w-4 h-4" />Add to calendar (.ics)</button>
        <p className="text-[11px] text-muted mt-2">Re-download after changing times; delete the old events first to avoid doubles.</p>
      </div>
    </Card>
  );
}

function ChecklistEditor({ kind, today }: { kind: 'habits' | 'supplements'; today: ISODate }) {
  const habits = useStore(s => s.habits);
  const supps = useStore(s => s.supplements);
  const items = kind === 'habits'
    ? habits.map(h => ({ id: h.id, text: h.label, time: h.time }))
    : supps.map(p => ({ id: p.id, text: p.name, time: p.time }));
  const edit = (fn: (d: ReturnType<typeof getState>) => void) => update(d => { fn(d); syncChecklist(d, today); });
  const patch = (id: string, text?: string, time?: string) => edit(d => {
    if (kind === 'habits') { const h = d.habits.find(x => x.id === id); if (h) { if (text !== undefined) h.label = text; if (time) h.time = time; } }
    else { const p = d.supplements.find(x => x.id === id); if (p) { if (text !== undefined) p.name = text; if (time) p.time = time; } }
  });
  const add = () => edit(d => {
    if (kind === 'habits') d.habits.push({ id: uid(), label: 'New habit', time: nowClock() });
    else d.supplements.push({ id: uid(), name: 'New supplement', time: nowClock() });
  });
  const remove = (id: string) => edit(d => {
    if (kind === 'habits') d.habits = d.habits.filter(x => x.id !== id); else d.supplements = d.supplements.filter(x => x.id !== id);
  });
  const noun = kind === 'habits' ? 'habit' : 'supplement';
  return (
    <Card title={kind === 'habits' ? 'Daily habits' : 'Supplements'} action={<button className="chip" onClick={add}><Icon name="plus" className="w-4 h-4" />Add</button>}>
      {items.length === 0 && <p className="text-sm text-muted">{kind === 'supplements' ? 'Add what you take and when, to tick it off each day.' : 'No habits yet.'}</p>}
      <div className="space-y-2">
        {items.map(it => (
          <div key={it.id} className="flex items-center gap-2">
            <TextField label={`${noun} name`} value={it.text} onChange={v => patch(it.id, v)} className="flex-1" />
            <TimeField label={`${it.text} time`} value={it.time} onChange={v => patch(it.id, undefined, v)} />
            <IconButton icon="trash" label={`Delete ${it.text}`} onClick={() => remove(it.id)} />
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted mt-2">Changes apply from today; past days keep the list they had.</p>
    </Card>
  );
}

const KINDS: { v: ExerciseKind; label: string }[] = [
  { v: 'strength', label: 'Reps' }, { v: 'timed', label: 'Timed hold' }, { v: 'interval', label: 'Intervals' }, { v: 'activity', label: 'Activity' },
];

function PlanEditor({ today }: { today: ISODate }) {
  const [day, setDay] = useState(weekdayMon(today));
  const [open, setOpen] = useState<string | null>(null);
  const plan = useStore(s => s.plan[day]);
  const edit = (fn: (exs: Exercise[], d: ReturnType<typeof getState>) => void) => update(d => fn(d.plan[day].exercises, d));
  const patch = (id: string, p: Partial<Exercise>) => edit(exs => { const e = exs.find(x => x.id === id); if (e) Object.assign(e, p); });
  const move = (i: number, by: number) => edit(exs => { const j = i + by; if (j < 0 || j >= exs.length) return; [exs[i], exs[j]] = [exs[j], exs[i]]; });
  const add = () => { const id = uid(); edit(exs => { exs.push({ id, name: 'New exercise', kind: 'strength', sets: 3, repMin: 8, repMax: 12, rest: 90 }); }); setOpen(id); };

  return (
    <Card title="Workout plan">
      <div className="flex gap-1 mb-3 overflow-x-auto no-scrollbar">
        {WEEKDAYS.map((d, i) => (
          <button key={d} onClick={() => setDay(i)} className={`px-3 h-8 rounded-full text-xs font-medium shrink-0 ${day === i ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{d}</button>
        ))}
      </div>
      <TextField label="Day name" value={plan.name} onChange={v => update(d => { d.plan[day].name = v; })} className="w-full mb-3 font-semibold" />
      <div className="space-y-2">
        {plan.exercises.map((e, i) => (
          <div key={e.id} className="rounded-xl border border-line">
            <button className="w-full flex items-center gap-2 p-3 text-left" onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id}>
              <span className="flex-1 font-medium truncate">{e.name}</span>
              <span className="text-xs text-muted">{KINDS.find(k => k.v === e.kind)?.label}</span>
              <Icon name="chevron" className={`w-4 h-4 text-muted transition-transform ${open === e.id ? 'rotate-90' : ''}`} />
            </button>
            {open === e.id && (
              <div className="px-3 pb-3 space-y-2">
                <TextField label="Exercise name" value={e.name} onChange={v => patch(e.id, { name: v })} className="w-full" />
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-muted">Type
                    <select className="field w-full mt-1" value={e.kind} onChange={ev => patch(e.id, { kind: ev.target.value as ExerciseKind, ...(ev.target.value === 'interval' ? { work: e.work ?? 20, recover: e.recover ?? 40 } : {}) })}>
                      {KINDS.map(k => <option key={k.v} value={k.v}>{k.label}</option>)}
                    </select>
                  </label>
                  {e.kind !== 'activity' && <label className="text-xs text-muted">{e.kind === 'interval' ? 'Rounds' : 'Sets'}<NumField label="Sets" value={e.sets} min={1} max={20} className="w-full mt-1" onCommit={v => v && patch(e.id, { sets: Math.round(v) })} /></label>}
                  {(e.kind === 'strength' || e.kind === 'timed') && <>
                    <label className="text-xs text-muted">{e.kind === 'timed' ? 'Min seconds' : 'Min reps'}<NumField label="Minimum" value={e.repMin} min={1} max={600} className="w-full mt-1" onCommit={v => v && patch(e.id, { repMin: Math.round(v), repMax: Math.max(Math.round(v), e.repMax) })} /></label>
                    <label className="text-xs text-muted">{e.kind === 'timed' ? 'Max seconds' : 'Max reps'}<NumField label="Maximum" value={e.repMax} min={1} max={600} className="w-full mt-1" onCommit={v => v && patch(e.id, { repMax: Math.max(Math.round(v), e.repMin) })} /></label>
                    <label className="text-xs text-muted">Rest (s)<NumField label="Rest seconds" value={e.rest} min={0} max={600} className="w-full mt-1" onCommit={v => v !== undefined && patch(e.id, { rest: Math.round(v) })} /></label>
                    <label className="text-xs text-muted">Load hint<TextField label="Load hint" value={e.load ?? ''} placeholder="e.g. bodyweight" onChange={v => patch(e.id, { load: v || undefined })} className="w-full mt-1" /></label>
                  </>}
                  {e.kind === 'interval' && <>
                    <label className="text-xs text-muted">Work (s)<NumField label="Work seconds" value={e.work} min={5} max={600} className="w-full mt-1" onCommit={v => v && patch(e.id, { work: Math.round(v) })} /></label>
                    <label className="text-xs text-muted">Easy (s)<NumField label="Recover seconds" value={e.recover} min={0} max={600} className="w-full mt-1" onCommit={v => v !== undefined && patch(e.id, { recover: Math.round(v) })} /></label>
                  </>}
                  {e.kind === 'activity' && <label className="text-xs text-muted col-span-2">Target<TextField label="Target" value={e.target ?? ''} placeholder="e.g. 10k steps" onChange={v => patch(e.id, { target: v })} className="w-full mt-1" /></label>}
                </div>
                <div className="flex gap-2 pt-1">
                  <button className="chip" onClick={() => move(i, -1)} disabled={i === 0}>Move up</button>
                  <button className="chip" onClick={() => move(i, 1)} disabled={i === plan.exercises.length - 1}>Move down</button>
                  <button className="chip text-rose-600 ml-auto" onClick={() => edit(exs => { exs.splice(i, 1); })}>Remove</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-2 mt-3">
        <button className="chip" onClick={add}><Icon name="plus" className="w-4 h-4" />Add exercise</button>
        <button className="chip ml-auto" onClick={() => { if (confirm('Replace your whole weekly plan with the default one? Your logged workouts are kept.')) update(d => { d.plan = defaultPlan(); }); }}>Reset plan</button>
      </div>
      <p className="text-[11px] text-muted mt-2">History is matched by exercise name, so keep names the same to track progress.</p>
    </Card>
  );
}

function Appearance() {
  const theme = useStore(s => s.settings.theme);
  const opts: { v: Theme; l: string }[] = [{ v: 'system', l: 'System' }, { v: 'light', l: 'Light' }, { v: 'dark', l: 'Dark' }];
  return (
    <Card title="Appearance">
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800" role="radiogroup" aria-label="Theme">
        {opts.map(o => (
          <button key={o.v} role="radio" aria-checked={theme === o.v} onClick={() => update(d => { d.settings.theme = o.v; })}
            className={`h-9 rounded-lg text-sm font-medium ${theme === o.v ? 'bg-white dark:bg-slate-950 shadow' : 'text-muted'}`}>{o.l}</button>
        ))}
      </div>
    </Card>
  );
}

function Backup({ today }: { today: ISODate }) {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const onFile = async (f?: File) => {
    if (!f) return;
    if (!confirm('Replace everything on this device with this backup?')) return;
    const err = importJSON(await f.text());
    setMsg(err ?? 'Backup restored.');
    if (file.current) file.current.value = '';
  };
  return (
    <Card title="Backup">
      <p className="text-xs text-muted mb-3">Everything is stored only on this device. Export a backup now and then, especially before clearing browser data or switching phones.</p>
      <div className="flex flex-wrap gap-2">
        <button className="chip" onClick={() => saveBlob(new Blob([exportJSON()], { type: 'application/json' }), `beastmode-backup-${today}.json`)}><Icon name="download" className="w-4 h-4" />Export</button>
        <button className="chip" onClick={() => file.current?.click()}><Icon name="upload" className="w-4 h-4" />Import</button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={e => void onFile(e.target.files?.[0])} />
        <button className="chip text-rose-600 ml-auto" onClick={() => { if (confirm('Delete all BeastMode data on this device? This cannot be undone.')) resetAll(today); }}>Erase all data</button>
      </div>
      {msg && <p className="text-xs mt-2" role="status">{msg}</p>}
    </Card>
  );
}
