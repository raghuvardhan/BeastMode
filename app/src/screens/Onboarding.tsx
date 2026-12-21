import { useState } from 'react';
import { update, useStore } from '../store';
import { requestPermission } from '../lib/reminders';
import { NumField, TimeField, Toggle } from '../components/ui';
import { Icon } from '../components/Icon';

export function Onboarding() {
  const g = useStore(s => s.settings.goals);
  const [goals, setGoals] = useState(g);
  const [reminders, setReminders] = useState(false);
  const finish = async () => {
    if (reminders) await requestPermission();
    update(d => { d.settings.goals = goals; d.settings.reminders = reminders; d.settings.onboarded = true; });
  };
  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className="card w-full max-w-md p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 grid place-items-center text-white mb-3"><Icon name="flame" className="w-6 h-6" /></div>
        <h1 id="ob-title" className="text-xl font-bold">Welcome to BeastMode</h1>
        <p className="text-sm text-muted mt-1">Set your daily targets. You can change these, your habits and your workout plan any time in Settings.</p>
        <div className="mt-4 divide-y divide-line">
          {([['proteinG', 'Protein', 'g per day', 20, 400], ['waterMl', 'Water', 'ml per day', 500, 8000], ['screenMins', 'Screen time', 'minutes per day', 5, 1440]] as const).map(([k, l, h, lo, hi]) => (
            <div key={k} className="flex items-center justify-between py-2.5">
              <div><div className="text-sm font-medium">{l}</div><div className="text-xs text-muted">{h}</div></div>
              <NumField label={`${l} goal`} value={goals[k]} min={lo} max={hi} className="w-24" onCommit={v => v !== undefined && setGoals(x => ({ ...x, [k]: v }))} />
            </div>
          ))}
          <div className="flex items-center justify-between py-2.5">
            <div><div className="text-sm font-medium">Screen curfew</div><div className="text-xs text-muted">phone away from</div></div>
            <TimeField label="Screen curfew" value={goals.curfew} onChange={v => setGoals(x => ({ ...x, curfew: v }))} />
          </div>
          <div className="flex items-center justify-between py-2.5">
            <div><div className="text-sm font-medium">Reminders</div><div className="text-xs text-muted">Notifications while the app is open</div></div>
            <Toggle label="Reminders" checked={reminders} onChange={setReminders} />
          </div>
        </div>
        <button onClick={() => void finish()} className="mt-5 w-full h-12 rounded-xl bg-brand text-white font-semibold active:scale-[0.99]">Get started</button>
        <p className="text-[11px] text-muted text-center mt-3">Your data stays on this device. Nothing is sent anywhere.</p>
      </div>
    </div>
  );
}
