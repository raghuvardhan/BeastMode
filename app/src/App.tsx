import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { load, update, useLoaded, useStore, newDay } from './store';
import { useToday } from './hooks';
import { prettyDate } from './lib/dates';
import { useReminders } from './lib/reminders';
import { Icon } from './components/Icon';
import { RestBar } from './components/timers';
import { Today } from './screens/Today';
import { Workout } from './screens/Workout';
import { Food } from './screens/Food';
import { Progress } from './screens/Progress';
import { Settings } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';

const TABS = [
  { k: 'today', label: 'Today', icon: 'today', title: 'Daily coach' },
  { k: 'workout', label: 'Workout', icon: 'workout', title: 'Workout' },
  { k: 'food', label: 'Food', icon: 'food', title: 'Nutrition' },
  { k: 'progress', label: 'Progress', icon: 'progress', title: 'Progress' },
  { k: 'settings', label: 'Settings', icon: 'settings', title: 'Settings' },
] as const;
type Tab = (typeof TABS)[number]['k'];

const readHash = (): Tab => {
  const h = location.hash.slice(1);
  return (TABS.some(t => t.k === h) ? h : 'today') as Tab;
};

function useTheme() {
  const theme = useStore(s => s.settings.theme);
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b1020' : '#f5f7fb');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) { if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000); },
  });
  if (!needRefresh) return null;
  return (
    <div className="fixed inset-x-0 top-[calc(0.75rem+env(safe-area-inset-top))] z-[70] px-3">
      <div className="mx-auto max-w-md card shadow-lg flex items-center gap-3 p-3" role="status">
        <span className="flex-1 text-sm font-medium">A new version of BeastMode is ready.</span>
        <button className="chip" onClick={() => setNeedRefresh(false)}>Later</button>
        <button className="chip bg-brand! text-white! border-brand!" onClick={() => void updateServiceWorker(true)}>Update</button>
      </div>
    </div>
  );
}

export default function App() {
  const loaded = useLoaded();
  const today = useToday();
  const [tab, setTab] = useState<Tab>(readHash);
  const onboarded = useStore(s => s.settings.onboarded);
  const hasToday = useStore(s => !!s.days[today]);
  useTheme();
  useReminders(today);

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const onHash = () => setTab(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // Start each day's log as soon as the app is opened, snapshotting that day's checklist.
  useEffect(() => { if (loaded && !hasToday) update(d => { d.days[today] ??= newDay(d); }); }, [loaded, hasToday, today]);

  const go = (t: string) => { location.hash = t; window.scrollTo({ top: 0 }); };
  const current = TABS.find(t => t.k === tab)!;

  if (!loaded) return <div className="min-h-dvh grid place-items-center text-muted text-sm">Loading…</div>;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur-md border-b border-line pt-[env(safe-area-inset-top)]">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="text-xs text-muted">{prettyDate(today)}</div>
          <h1 className="text-xl font-bold tracking-tight">{current.title}</h1>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-4 pb-[calc(9rem+env(safe-area-inset-bottom))]">
        {tab === 'today' && <Today today={today} go={go} />}
        {tab === 'workout' && <Workout today={today} />}
        {tab === 'food' && <Food today={today} go={go} />}
        {tab === 'progress' && <Progress today={today} />}
        {tab === 'settings' && <Settings today={today} />}
      </main>

      <RestBar />

      <nav aria-label="Main" className="fixed bottom-0 inset-x-0 z-40 bg-[var(--card)]/95 backdrop-blur-md border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-md mx-auto grid grid-cols-5">
          {TABS.map(t => (
            <button key={t.k} onClick={() => go(t.k)} aria-current={tab === t.k ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 pt-2 pb-1.5 min-h-14 text-[11px] font-medium transition-colors ${tab === t.k ? 'text-brand' : 'text-muted'}`}>
              <Icon name={t.icon} className="w-6 h-6" />{t.label}
            </button>
          ))}
        </div>
      </nav>

      <UpdatePrompt />
      {!onboarded && <Onboarding />}
    </div>
  );
}
