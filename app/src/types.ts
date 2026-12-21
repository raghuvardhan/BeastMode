/** Local calendar date, YYYY-MM-DD, in the user's own time zone. */
export type ISODate = string;
/** Local clock time, HH:MM (24h). */
export type ClockTime = string;

export interface Habit { id: string; label: string; time: ClockTime }
export interface Supplement { id: string; name: string; time: ClockTime }

export type ExerciseKind = 'strength' | 'timed' | 'interval' | 'activity';

export interface Exercise {
  id: string;
  name: string;
  kind: ExerciseKind;
  sets: number;
  /** strength: rep range; timed: seconds range */
  repMin: number;
  repMax: number;
  /** rest between sets, seconds */
  rest: number;
  /** interval: work / recover seconds and rounds use `sets` */
  work?: number;
  recover?: number;
  /** activity: free-text target, e.g. "10k steps" */
  target?: string;
  /** suggested load, free text e.g. "bodyweight" */
  load?: string;
}

export interface PlanDay { name: string; exercises: Exercise[] }

export interface Goals {
  proteinG: number;
  waterMl: number;
  screenMins: number;
  curfew: ClockTime;
}

export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  goals: Goals;
  reminders: boolean;
  theme: Theme;
  onboarded: boolean;
  /** kg added when the app suggests progressing a lift */
  loadStep: number;
}

export interface SetLog { weight?: number; reps?: number; done: boolean }

export interface ExerciseLog { name: string; kind: ExerciseKind; sets: SetLog[] }

export interface Meal { id: string; name: string; protein: number }

export interface BodyLog { weightKg?: number; waistCm?: number; sleepH?: number }

export interface DayLog {
  /** Habits and supplements as they were on this day, so later edits never rewrite history. */
  habits: { id: string; label: string }[];
  supps: { id: string; name: string }[];
  habitsDone: Record<string, boolean>;
  suppsDone: Record<string, boolean>;
  meals: Meal[];
  waterMl: number;
  screenMins?: number;
  workout?: { planName: string; exercises: Record<string, ExerciseLog> };
  body?: BodyLog;
}

export interface AppState {
  version: 2;
  firstDay: ISODate;
  settings: Settings;
  habits: Habit[];
  supplements: Supplement[];
  /** Monday = index 0 … Sunday = index 6 */
  plan: PlanDay[];
  days: Record<ISODate, DayLog>;
}
