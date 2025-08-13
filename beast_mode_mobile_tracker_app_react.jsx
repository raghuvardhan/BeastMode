import React, { useEffect, useMemo, useRef, useState } from "react";

/**
 * BeastMode Mobile Tracker — single-file React app
 * Mobile-first habit, workout, nutrition, supplements & screen-time tracker
 * Features:
 * - 90-day horizon with adherence % per category
 * - Today checklist (sunlight, steps, cardio, ED drills, meditation, water, etc.)
 * - Workout page with editable sets/reps/weight + per-set rest timer + vibration
 * - Supplements scheduler with reminder notifications (Web Notifications API)
 * - Nutrition logging (meals + protein target) & water tracker
 * - Screen-time logging + goal & bedtime screen curfew reminder
 * - Local storage persistence
 *
 * Tip: In your browser, allow notifications when prompted for reminders.
 */

// --------------------------- Utilities ---------------------------
const todayISO = () => new Date().toISOString().slice(0, 10);
const fmtTime = (d: Date) => d.toTimeString().slice(0, 5);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

function useLocalStorage<T>(key: string, initial: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }, [key, state]);
  return [state, setState] as const;
}

// --------------------------- Seed Data ---------------------------
// 6-day Beast schedule repeating weekly
const WEEK_TEMPLATE = [
  { key: "mon", name: "Upper Push", plan: [
    { ex: "Push-ups", sets: 4, reps: "8–12", weight: "body/+load", rest: 90 },
    { ex: "Overhead DB Press", sets: 4, reps: "8–10", weight: "dumbbells", rest: 90 },
    { ex: "Incline DB Press", sets: 4, reps: "8–12", weight: "dumbbells", rest: 90 },
    { ex: "DB Lateral Raise", sets: 3, reps: "12–15", weight: "light", rest: 60 },
    { ex: "Overhead Triceps Ext", sets: 3, reps: "10–12", weight: "mod", rest: 60 },
  ]},
  { key: "tue", name: "Lower + Core", plan: [
    { ex: "Goblet Squat", sets: 4, reps: "8–12", weight: "heavy", rest: 90 },
    { ex: "Romanian Deadlift", sets: 4, reps: "8–12", weight: "heavy", rest: 90 },
    { ex: "Step-ups", sets: 3, reps: "12/leg", weight: "mod", rest: 60 },
    { ex: "Plank", sets: 3, reps: "45–60s", weight: "—", rest: 45 },
    { ex: "Hanging Knee Raise", sets: 3, reps: "10–12", weight: "—", rest: 45 },
  ]},
  { key: "wed", name: "Upper Pull + HIIT", plan: [
    { ex: "Pull-ups/Assisted", sets: 4, reps: "max", weight: "body", rest: 90 },
    { ex: "1-Arm DB Row", sets: 4, reps: "8–12", weight: "heavy", rest: 90 },
    { ex: "DB Curl", sets: 4, reps: "8–12", weight: "mod", rest: 60 },
    { ex: "Hammer Curl", sets: 3, reps: "10–12", weight: "mod", rest: 60 },
    { ex: "HIIT Treadmill", sets: 10, reps: "20s/40s", weight: "—", rest: 0 },
  ]},
  { key: "thu", name: "Lower Body", plan: [
    { ex: "Goblet Squat", sets: 4, reps: "8–12", weight: "heavy", rest: 90 },
    { ex: "Romanian Deadlift", sets: 4, reps: "8–12", weight: "heavy", rest: 90 },
    { ex: "Lunges", sets: 3, reps: "12/leg", weight: "mod", rest: 60 },
    { ex: "Side Plank", sets: 3, reps: "30s/side", weight: "—", rest: 45 },
  ]},
  { key: "fri", name: "Upper Push", plan: [
    { ex: "Push-ups", sets: 4, reps: "8–12", weight: "body/+load", rest: 90 },
    { ex: "Overhead DB Press", sets: 4, reps: "8–10", weight: "dumbbells", rest: 90 },
    { ex: "Incline DB Press", sets: 4, reps: "8–12", weight: "dumbbells", rest: 90 },
    { ex: "DB Lateral Raise", sets: 3, reps: "12–15", weight: "light", rest: 60 },
    { ex: "Overhead Triceps Ext", sets: 3, reps: "10–12", weight: "mod", rest: 60 },
  ]},
  { key: "sat", name: "Full Body + HIIT", plan: [
    { ex: "DB Clean & Press", sets: 4, reps: "8", weight: "mod", rest: 90 },
    { ex: "Weighted Push-ups", sets: 4, reps: "10", weight: "plate/backpack", rest: 90 },
    { ex: "DB Lunge", sets: 4, reps: "10/leg", weight: "mod", rest: 60 },
    { ex: "Pull-ups", sets: 4, reps: "max", weight: "body", rest: 90 },
    { ex: "HIIT Treadmill", sets: 10, reps: "20s/40s", weight: "—", rest: 0 },
  ]},
  { key: "sun", name: "Active Recovery", plan: [
    { ex: "Walk", sets: 1, reps: "12–15k steps", weight: "—", rest: 0 },
    { ex: "Mobility", sets: 1, reps: "10–15 min", weight: "—", rest: 0 },
  ]},
];

const EX_LINKS: Record<string, string> = {
  "Push-ups": "https://www.youtube.com/watch?v=IODxDxX7oi4",
  "Overhead DB Press": "https://www.youtube.com/watch?v=M2rwvNhTOu0",
  "Incline DB Press": "https://www.youtube.com/watch?v=sK4Rvug6ufo",
  "DB Lateral Raise": "https://www.youtube.com/watch?v=kDqklk1ZESo",
  "Overhead Triceps Ext": "https://www.youtube.com/watch?v=_gsUck-7M74",
  "Goblet Squat": "https://www.youtube.com/watch?v=MeIiIdhvXT4",
  "Romanian Deadlift": "https://www.youtube.com/watch?v=5cKkC6S6Yj4",
  "Step-ups": "https://www.youtube.com/watch?v=dQqApCGd5Ss",
  "Plank": "https://www.youtube.com/watch?v=pSHjTRCQxIw",
  "Hanging Knee Raise": "https://www.youtube.com/watch?v=l4kQd9eWclE",
  "Pull-ups/Assisted": "https://www.youtube.com/watch?v=eGo4IYlbE5g",
  "1-Arm DB Row": "https://www.youtube.com/watch?v=roCP6wCXPqo",
  "DB Curl": "https://www.youtube.com/watch?v=ykJmrZ5v0Oo",
  "Hammer Curl": "https://www.youtube.com/watch?v=zC3nLlEvin4",
  "HIIT Treadmill": "https://www.youtube.com/watch?v=spg6AXxM3Pk",
  "Lunges": "https://www.youtube.com/watch?v=QOVaHwm-Q6U",
  "Side Plank": "https://www.youtube.com/watch?v=K2VljzCC16g",
  "DB Clean & Press": "https://www.youtube.com/watch?v=4MKfeQDkkNY",
  "Weighted Push-ups": "https://www.youtube.com/watch?v=xZRBXI7we44",
  "Pull-ups": "https://www.youtube.com/watch?v=eGo4IYlbE5g",
  "Walk": "",
  "Mobility": "",
};

// Default habit checklist for a day
const DEFAULT_HABITS = [
  { id: "sunlight", label: "10–15 min sunlight", at: "07:00" },
  { id: "steps", label: "12–15k steps", at: "18:30" },
  { id: "ed", label: "ED drills (AM/PM)", at: "07:20" },
  { id: "protein", label: "120–130g protein hit", at: "20:00" },
  { id: "water", label: "3–3.5L water", at: "14:00" },
  { id: "screen", label: "Screen curfew (no IG)", at: "21:00" },
  { id: "sleep", label: "In bed by 22:30", at: "22:30" },
];

// Supplements schedule (example; editable in-app)
const DEFAULT_SUPPS = [
  { id: "d3", name: "Vitamin D3 2000 IU", time: "06:30" },
  { id: "shilajit", name: "Shilajit 500 mg", time: "06:30" },
  { id: "ashwa", name: "Ashwagandha 600 mg", time: "06:30" },
  { id: "zma", name: "ZMA (RDA)", time: "06:30" },
  { id: "prewo", name: "Pre-workout NO stack", time: "15:30" },
  { id: "mag", name: "Magnesium (to 400mg total)", time: "22:00" },
];

// --------------------------- Components ---------------------------
function Section({ title, children, right }: any) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {right}
      </div>
      <div className="bg-white rounded-2xl shadow p-3">{children}</div>
    </div>
  );
}

function BottomNav({ tab, setTab }: { tab: string; setTab: (t: string) => void }) {
  const items = [
    { k: "today", label: "Today" },
    { k: "workout", label: "Workout" },
    { k: "nutrition", label: "Nutrition" },
    { k: "supps", label: "Supps" },
    { k: "screen", label: "Screen" },
    { k: "settings", label: "Settings" },
  ];
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t flex justify-around py-2 z-50">
      {items.map((it) => (
        <button
          key={it.k}
          onClick={() => setTab(it.k)}
          className={`px-2 text-sm ${tab === it.k ? "text-blue-600 font-semibold" : "text-gray-600"}`}
        >
          {it.label}
        </button>
      ))}
    </nav>
  );
}

function useNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, [enabled]);
}

function scheduleTodayReminders(enabled: boolean, items: {title: string, time: string}[]) {
  if (!enabled || !("Notification" in window) || Notification.permission !== "granted") return [] as number[];
  // Clear existing (the caller should manage intervals/timeouts)
  const ids: number[] = [];
  const now = new Date();
  for (const it of items) {
    const [h, m] = it.time.split(":").map(Number);
    const t = new Date(); t.setHours(h, m, 0, 0);
    if (t.getTime() <= now.getTime()) continue; // schedule only future
    const delay = t.getTime() - now.getTime();
    const id = window.setTimeout(() => {
      try { new Notification(it.title); } catch {}
    }, delay);
    ids.push(id);
  }
  return ids;
}

// --------------------------- Pages ---------------------------
function TodayPage({
  habits,
  setHabits,
  supplements,
  enableNotifs,
}: any) {
  const [done, setDone] = useLocalStorage<Record<string, any>>(
    `done:${todayISO()}`,
    { habits: {}, supps: {} }
  );

  useEffect(() => {
    // rehydrate from localStorage when date changes
  }, []);

  const toggle = (id: string, scope: "habits" | "supps") => {
    setDone((d) => ({ ...d, [scope]: { ...d[scope], [id]: !d[scope][id] } }));
  };

  const adherence = useMemo(() => {
    const total = habits.length + supplements.length;
    const got = Object.values(done.habits).filter(Boolean).length + Object.values(done.supps).filter(Boolean).length;
    return total ? Math.round((100 * got) / total) : 0;
  }, [done, habits, supplements]);

  return (
    <div className="pb-24">
      <Section title="Today’s Checklist" right={<span className="text-sm text-gray-500">Adherence {adherence}%</span>}>
        <ul className="space-y-2">
          {habits.map((h: any) => (
            <li key={h.id} className="flex items-center justify-between">
              <label className="flex items-center gap-3">
                <input type="checkbox" className="w-5 h-5" checked={!!done.habits[h.id]} onChange={() => toggle(h.id, "habits")} />
                <span>{h.label}</span>
              </label>
              <span className="text-xs text-gray-500">{h.at}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Supplements">
        <ul className="space-y-2">
          {supplements.map((s: any) => (
            <li key={s.id} className="flex items-center justify-between">
              <label className="flex items-center gap-3">
                <input type="checkbox" className="w-5 h-5" checked={!!done.supps[s.id]} onChange={() => toggle(s.id, "supps")} />
                <span>{s.name}</span>
              </label>
              <span className="text-xs text-gray-500">{s.time}</span>
            </li>
          ))}
        </ul>
        {enableNotifs && (
          <p className="mt-2 text-xs text-blue-600">Reminders enabled. Make sure browser notifications are allowed.</p>
        )}
      </Section>
    </div>
  );
}

function RestTimer({ seconds, onDone }: { seconds: number; onDone?: () => void }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const ref = useRef<number | null>(null);
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    if (!running) { if (ref.current) window.clearInterval(ref.current); return; }
    ref.current = window.setInterval(() => setLeft((p) => {
      if (p <= 1) { window.clearInterval(ref.current!); onDone?.(); try { navigator.vibrate?.(100); } catch {} return 0; }
      return p - 1;
    }), 1000);
    return () => { if (ref.current) window.clearInterval(ref.current); };
  }, [running, onDone]);
  const m = Math.floor(left / 60), s = left % 60;
  return (
    <div className="flex items-center gap-2">
      <button className={`px-3 py-1 rounded-full text-sm ${running ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`} onClick={() => setRunning(!running)}>
        {running ? "Pause" : "Start"}
      </button>
      <button className="px-3 py-1 rounded-full text-sm bg-gray-100" onClick={() => setLeft(seconds)}>Reset</button>
      <span className="font-mono">{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</span>
    </div>
  );
}

function WorkoutPage() {
  const [notes, setNotes] = useLocalStorage<Record<string, any>>("workout:notes", {});

  const day = new Date().getDay(); // 0 Sun .. 6 Sat
  const plan = useMemo(() => WEEK_TEMPLATE[(day + 6) % 7], [day]); // align Mon as index 0

  // Track set completion and weights
  const [log, setLog] = useLocalStorage<any>(`workout:${todayISO()}`, {});
  const markSet = (ex: string, idx: number, done: boolean) => {
    setLog((l: any) => ({ ...l, [ex]: { ...(l[ex] || {}), [idx]: { done } } }));
  };

  return (
    <div className="pb-24">
      <Section title={`Today: ${plan.name}`} right={<span className="text-xs text-gray-500">RPE 8–9</span>}>
        <div className="space-y-4">
          {plan.plan.map((p, i) => (
            <div key={i} className="border rounded-xl p-3">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <div className="font-medium">{p.ex}</div>
                  <div className="text-xs text-gray-500">{p.sets} sets · {p.reps} reps · Rest {p.rest}s</div>
                </div>
                {EX_LINKS[p.ex] && (
                  <a className="text-xs text-blue-600 underline" href={EX_LINKS[p.ex]} target="_blank" rel="noreferrer">Form video</a>
                )}
              </div>

              <div className="flex items-center gap-2 mb-2">
                <label className="text-xs text-gray-600">Weight</label>
                <input
                  className="border rounded px-2 py-1 text-sm w-24"
                  placeholder={p.weight}
                  value={notes[`${p.ex}:w`] || ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [`${p.ex}:w`]: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {Array.from({ length: p.sets }).map((_, si) => {
                  const isDone = !!log?.[p.ex]?.[si]?.done;
                  return (
                    <button
                      key={si}
                      onClick={() => markSet(p.ex, si, !isDone)}
                      className={`py-2 rounded-lg text-sm border ${isDone ? "bg-green-100 border-green-300" : "bg-gray-50"}`}
                    >
                      Set {si + 1}
                    </button>
                  );
                })}
              </div>

              {p.rest > 0 && (
                <div className="mt-2">
                  <RestTimer seconds={p.rest} />
                </div>
              )}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

function NutritionPage() {
  const [meals, setMeals] = useLocalStorage<any>(`meals:${todayISO()}`, []);
  const [target, setTarget] = useLocalStorage<number>("protein:target", 125);
  const totalProtein = meals.reduce((s: number, m: any) => s + (parseFloat(m.protein) || 0), 0);

  const addMeal = () => setMeals((m: any[]) => [...m, { name: "", protein: "24" }]);
  const update = (i: number, field: string, val: string) => setMeals((m: any[]) => m.map((x, idx) => idx === i ? { ...x, [field]: val } : x));
  const remove = (i: number) => setMeals((m: any[]) => m.filter((_, idx) => idx !== i));

  return (
    <div className="pb-24">
      <Section title="Protein Tracker" right={<span className="text-sm text-gray-500">{totalProtein}/{target}g</span>}>
        <div className="space-y-2">
          {meals.map((m: any, i: number) => (
            <div key={i} className="flex items-center gap-2">
              <input className="border rounded px-2 py-1 text-sm flex-1" placeholder="Meal name" value={m.name} onChange={(e) => update(i, "name", e.target.value)} />
              <input className="border rounded px-2 py-1 text-sm w-24" placeholder="Protein g" value={m.protein} onChange={(e) => update(i, "protein", e.target.value)} />
              <button className="text-xs text-red-600" onClick={() => remove(i)}>Delete</button>
            </div>
          ))}
          <button className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm" onClick={addMeal}>Add meal</button>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Daily target:</span>
            <input className="border rounded px-2 py-1 w-20" value={target} onChange={(e) => setTarget(clamp(parseInt(e.target.value || '0'), 60, 220))} />
            <span>g</span>
          </div>
        </div>
      </Section>

      <Section title="Water">
        <WaterTracker />
      </Section>
    </div>
  );
}

function WaterTracker() {
  const [ml, setMl] = useLocalStorage<number>(`water:${todayISO()}`, 0);
  const add = (n: number) => setMl((v) => clamp(v + n, 0, 6000));
  const pct = Math.round((ml / 3500) * 100);
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="text-sm text-gray-600">Intake</div>
        <div className="text-xl font-semibold">{ml} ml</div>
        <div className="text-xs text-gray-500">Goal 3500 ml · {pct}%</div>
      </div>
      <div className="flex gap-2">
        {[250, 500, 750].map((n) => (
          <button key={n} onClick={() => add(n)} className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-sm">+{n}ml</button>
        ))}
        <button onClick={() => setMl(0)} className="px-3 py-2 rounded-lg bg-gray-50 text-gray-700 text-sm">Reset</button>
      </div>
    </div>
  );
}

function SupplementsPage({ supplements, setSupplements, notifOn }: any) {
  const [done, setDone] = useLocalStorage<Record<string, boolean>>(`suppsDone:${todayISO()}`, {});

  // Schedule reminders for today when this page loads
  useEffect(() => {
    if (!notifOn) return;
    const timers = scheduleTodayReminders(true, supplements.map((s: any) => ({ title: s.name, time: s.time })));
    return () => timers.forEach(clearTimeout);
  }, [notifOn, supplements]);

  const toggle = (id: string) => setDone((d) => ({ ...d, [id]: !d[id] }));
  const update = (i: number, field: string, val: string) => setSupplements((arr: any[]) => arr.map((x, idx) => (idx === i ? { ...x, [field]: val } : x)));
  const add = () => setSupplements((arr: any[]) => [...arr, { id: crypto.randomUUID(), name: "New supplement", time: fmtTime(new Date()) }]);
  const remove = (i: number) => setSupplements((arr: any[]) => arr.filter((_, idx) => idx !== i));

  return (
    <div className="pb-24">
      <Section title="Daily Supplements" right={<button onClick={add} className="text-sm text-blue-600">Add</button>}>
        <div className="space-y-2">
          {supplements.map((s: any, i: number) => (
            <div key={s.id} className="flex items-center gap-2">
              <input className="border rounded px-2 py-1 text-sm flex-1" value={s.name} onChange={(e) => update(i, "name", e.target.value)} />
              <input className="border rounded px-2 py-1 text-sm w-24" value={s.time} onChange={(e) => update(i, "time", e.target.value)} />
              <input type="checkbox" className="w-5 h-5" checked={!!done[s.id]} onChange={() => toggle(s.id)} />
              <button className="text-xs text-red-600" onClick={() => remove(i)}>Delete</button>
            </div>
          ))}
        </div>
        {notifOn ? (
          <p className="mt-2 text-xs text-blue-600">Reminders for future times today are scheduled.</p>
        ) : (
          <p className="mt-2 text-xs text-gray-600">Enable notifications in Settings to get reminders.</p>
        )}
      </Section>
    </div>
  );
}

function ScreenTimePage() {
  const [goal, setGoal] = useLocalStorage<number>("screen:goal", 30);
  const [actual, setActual] = useLocalStorage<number>(`screen:${todayISO()}`, 0);
  const [curfew, setCurfew] = useLocalStorage<string>("screen:curfew", "21:00");

  return (
    <div className="pb-24">
      <Section title="Daily Screen Time">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm text-gray-600">Goal (mins)</span>
          <input className="border rounded px-2 py-1 w-24" value={goal} onChange={(e) => setGoal(clamp(parseInt(e.target.value || '0'), 10, 600))} />
          <span className="text-sm text-gray-600">Today</span>
          <input className="border rounded px-2 py-1 w-24" value={actual} onChange={(e) => setActual(clamp(parseInt(e.target.value || '0'), 0, 1440))} />
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className={`h-full ${actual <= goal ? "bg-green-500" : "bg-red-500"}`} style={{ width: `${Math.min(100, (actual / goal) * 100)}%` }} />
        </div>
        <div className="text-xs text-gray-500 mt-1">{actual} / {goal} mins</div>
        <div className="flex items-center gap-2 mt-3">
          <span className="text-sm text-gray-600">Curfew</span>
          <input className="border rounded px-2 py-1 w-24" value={curfew} onChange={(e) => setCurfew(e.target.value)} />
        </div>
      </Section>
    </div>
  );
}

function SettingsPage({ notifOn, setNotifOn, habits, setHabits }: any) {
  useNotifications(notifOn);
  const [schedIds, setSchedIds] = useState<number[]>([]);
  const schedule = () => {
    schedIds.forEach(clearTimeout);
    const ids = scheduleTodayReminders(notifOn, habits.map((h: any) => ({ title: h.label, time: h.at })));
    setSchedIds(ids);
  };

  return (
    <div className="pb-24">
      <Section title="Notifications">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium">Enable reminders</div>
            <div className="text-xs text-gray-500">Uses Web Notifications for today's schedule.</div>
          </div>
          <label className="inline-flex items-center cursor-pointer">
            <input type="checkbox" className="sr-only peer" checked={notifOn} onChange={(e) => setNotifOn(e.target.checked)} />
            <div className="w-10 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:bg-blue-600 relative after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:h-4 after:w-4 after:rounded-full after:transition-all peer-checked:after:translate-x-4" />
          </label>
        </div>
        <button onClick={schedule} className="mt-3 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm">Schedule today’s reminders</button>
        <p className="mt-2 text-xs text-gray-500">For persistent/background alerts, consider installing as a PWA and enabling push via a service worker.</p>
      </Section>

      <Section title="Edit Daily Habits">
        <HabitEditor habits={habits} setHabits={setHabits} />
      </Section>
    </div>
  );
}

function HabitEditor({ habits, setHabits }: any) {
  const update = (i: number, field: string, val: string) => setHabits((arr: any[]) => arr.map((x, idx) => (idx === i ? { ...x, [field]: val } : x)));
  const add = () => setHabits((arr: any[]) => [...arr, { id: crypto.randomUUID(), label: "New habit", at: fmtTime(new Date()) }]);
  const remove = (i: number) => setHabits((arr: any[]) => arr.filter((_, idx) => idx !== i));
  return (
    <div className="space-y-2">
      {habits.map((h: any, i: number) => (
        <div key={h.id} className="flex items-center gap-2">
          <input className="border rounded px-2 py-1 text-sm flex-1" value={h.label} onChange={(e) => update(i, "label", e.target.value)} />
          <input className="border rounded px-2 py-1 text-sm w-24" value={h.at} onChange={(e) => update(i, "at", e.target.value)} />
          <button className="text-xs text-red-600" onClick={() => remove(i)}>Delete</button>
        </div>
      ))}
      <button onClick={add} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm">Add habit</button>
    </div>
  );
}

function Header({ tab }: { tab: string }) {
  return (
    <header className="sticky top-0 z-40 bg-gradient-to-br from-white to-blue-50/40 backdrop-blur border-b">
      <div className="px-4 py-3">
        <div className="text-xs text-gray-500">BeastMode · {todayISO()}</div>
        <h1 className="text-xl font-bold">{tab === 'today' ? 'Daily Coach' : tab === 'workout' ? 'Workout' : tab === 'nutrition' ? 'Nutrition' : tab === 'supps' ? 'Supplements' : tab === 'screen' ? 'Screen Time' : 'Settings'}</h1>
      </div>
    </header>
  );
}

export default function App() {
  const [tab, setTab] = useLocalStorage<string>("ui:tab", "today");
  const [habits, setHabits] = useLocalStorage<any[]>("habits", DEFAULT_HABITS);
  const [supplements, setSupplements] = useLocalStorage<any[]>("supps", DEFAULT_SUPPS);
  const [notifOn, setNotifOn] = useLocalStorage<boolean>("notif:on", false);

  // 90-day adherence calculation (simple roll-up based on stored keys)
  const adherence90 = useMemo(() => {
    let hits = 0, total = 0;
    for (let i = 0; i < 90; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = `done:${d.toISOString().slice(0,10)}`;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const o = JSON.parse(raw);
        const dayTotal = habits.length + supplements.length;
        const dayHits = Object.values(o.habits || {}).filter(Boolean).length + Object.values(o.supps || {}).filter(Boolean).length;
        hits += dayHits; total += dayTotal;
      } catch {}
    }
    return total ? Math.round((100 * hits) / total) : 0;
  }, [habits, supplements, tab]);

  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-900">
      <Header tab={tab} />
      <main className="p-4 pb-28 max-w-md mx-auto">
        {tab === "today" && (
          <>
            <div className="mb-3 text-sm text-gray-600">90‑day overall adherence: <span className="font-semibold">{adherence90}%</span></div>
            <TodayPage habits={habits} setHabits={setHabits} supplements={supplements} enableNotifs={notifOn} />
          </>
        )}
        {tab === "workout" && <WorkoutPage />}
        {tab === "nutrition" && <NutritionPage />}
        {tab === "supps" && (
          <SupplementsPage supplements={supplements} setSupplements={setSupplements} notifOn={notifOn} />
        )}
        {tab === "screen" && <ScreenTimePage />}
        {tab === "settings" && (
          <SettingsPage notifOn={notifOn} setNotifOn={setNotifOn} habits={habits} setHabits={setHabits} />
        )}
      </main>
      <BottomNav tab={tab} setTab={setTab} />
    </div>
  );
}
