import type { AppState, Exercise, ExerciseKind, Habit, PlanDay, Settings } from './types';
import { uid } from './lib/id';

function ex(name: string, kind: ExerciseKind, sets: number, repMin: number, repMax: number, rest: number, extra: Partial<Exercise> = {}): Exercise {
  return { id: uid(), name, kind, sets, repMin, repMax, rest, ...extra };
}
const s = (name: string, sets: number, lo: number, hi: number, rest: number, load?: string) => ex(name, 'strength', sets, lo, hi, rest, { load });
const timed = (name: string, sets: number, lo: number, hi: number, rest: number) => ex(name, 'timed', sets, lo, hi, rest);
const hiit = (name: string, rounds: number, work: number, recover: number) => ex(name, 'interval', rounds, 0, 0, 0, { work, recover });
const act = (name: string, target: string) => ex(name, 'activity', 1, 0, 0, 0, { target });

const upperPush = () => [
  s('Push-ups', 4, 8, 12, 90, 'bodyweight'),
  s('Overhead DB Press', 4, 8, 10, 90),
  s('Incline DB Press', 4, 8, 12, 90),
  s('DB Lateral Raise', 3, 12, 15, 60, 'light'),
  s('Overhead Triceps Extension', 3, 10, 12, 60),
];

/** A 6-day split; fully editable in Settings → Workout plan. */
export function defaultPlan(): PlanDay[] {
  return [
    { name: 'Upper Push', exercises: upperPush() },
    { name: 'Lower + Core', exercises: [
      s('Goblet Squat', 4, 8, 12, 90), s('Romanian Deadlift', 4, 8, 12, 90), s('Step-ups (per leg)', 3, 12, 12, 60),
      timed('Plank', 3, 45, 60, 45), s('Hanging Knee Raise', 3, 10, 12, 45, 'bodyweight'),
    ] },
    { name: 'Upper Pull + HIIT', exercises: [
      s('Pull-ups', 4, 5, 10, 90, 'bodyweight'), s('One-arm DB Row', 4, 8, 12, 90), s('DB Curl', 4, 8, 12, 60),
      s('Hammer Curl', 3, 10, 12, 60), hiit('Treadmill HIIT', 10, 20, 40),
    ] },
    { name: 'Lower Body', exercises: [
      s('Goblet Squat', 4, 8, 12, 90), s('Romanian Deadlift', 4, 8, 12, 90), s('Lunges (per leg)', 3, 12, 12, 60),
      timed('Side Plank (per side)', 3, 30, 30, 45),
    ] },
    { name: 'Upper Push', exercises: upperPush() },
    { name: 'Full Body + HIIT', exercises: [
      s('DB Clean & Press', 4, 8, 8, 90), s('Weighted Push-ups', 4, 10, 10, 90), s('DB Lunge (per leg)', 4, 10, 10, 60),
      s('Pull-ups', 4, 5, 10, 90, 'bodyweight'), hiit('Treadmill HIIT', 10, 20, 40),
    ] },
    { name: 'Active Recovery', exercises: [act('Walk', '12–15k steps'), act('Mobility', '10–15 min')] },
  ];
}

export function defaultHabits(): Habit[] {
  return [
    { id: uid(), label: 'Morning sunlight, 10 min', time: '07:00' },
    { id: uid(), label: 'Mobility or stretching', time: '07:20' },
    { id: uid(), label: 'Hit step goal', time: '18:30' },
    { id: uid(), label: 'Read 20 minutes', time: '21:30' },
    { id: uid(), label: 'In bed by 22:30', time: '22:30' },
  ];
}

export function defaultSettings(): Settings {
  return {
    goals: { proteinG: 120, waterMl: 3000, screenMins: 60, curfew: '21:30' },
    reminders: false,
    theme: 'system',
    onboarded: false,
    loadStep: 2.5,
  };
}

export function initialState(today: string): AppState {
  return {
    version: 2,
    firstDay: today,
    settings: defaultSettings(),
    habits: defaultHabits(),
    supplements: [],
    plan: defaultPlan(),
    days: {},
  };
}

/** YouTube search for the exercise, so links never go stale. */
export const formVideoUrl = (name: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(name.replace(/\s*\(.*?\)/g, '') + ' proper form')}`;
