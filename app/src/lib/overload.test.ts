import { describe, expect, it } from 'vitest';
import type { DayLog, Exercise } from '../types';
import { history, suggestion, summarise } from './overload';

const ex: Exercise = { id: 'e', name: 'Goblet Squat', kind: 'strength', sets: 3, repMin: 8, repMax: 12, rest: 90 };
const log = (sets: { weight?: number; reps?: number; done: boolean }[]): DayLog => ({
  habits: [], supps: [], habitsDone: {}, suppsDone: {}, meals: [], waterMl: 0,
  workout: { planName: 'Legs', exercises: { x: { name: 'goblet squat ', kind: 'strength', sets } } },
});

describe('history', () => {
  it('finds past sessions by name, newest first, excluding today', () => {
    const days = {
      '2026-12-14': log([{ weight: 20, reps: 10, done: true }]),
      '2026-12-17': log([{ weight: 22, reps: 8, done: true }, { weight: 22, reps: 8, done: false }]),
      '2026-12-21': log([{ weight: 24, reps: 8, done: true }]),
    };
    const h = history(days, 'Goblet Squat', '2026-12-21');
    expect(h.map(s => s.date)).toEqual(['2026-12-17', '2026-12-14']);
    expect(h[0].sets).toHaveLength(1); // only completed sets
  });
});

describe('suggestion', () => {
  it('adds load once every set hits the top of the range', () => {
    const last = { date: 'd', sets: [12, 12, 12].map(r => ({ weight: 20, reps: r, done: true })) };
    expect(suggestion(ex, last, 2.5)).toContain('22.5kg');
  });
  it('asks for another rep otherwise', () => {
    const last = { date: 'd', sets: [12, 10, 9].map(r => ({ weight: 20, reps: r, done: true })) };
    expect(suggestion(ex, last, 2.5)).toContain('one more rep');
  });
  it('flags unfinished sessions', () => {
    const last = { date: 'd', sets: [{ weight: 20, reps: 12, done: true }] };
    expect(suggestion(ex, last, 2.5)).toContain('1/3');
  });
  it('stays quiet without history or for intervals', () => {
    expect(suggestion(ex, undefined, 2.5)).toBeNull();
    expect(suggestion({ ...ex, kind: 'interval' }, { date: 'd', sets: [] }, 2.5)).toBeNull();
  });
  it('summarises sets', () => {
    expect(summarise([{ weight: 20, reps: 10, done: true }, { reps: 45, done: true }], 'strength')).toBe('20kg×10, 45');
  });
});
