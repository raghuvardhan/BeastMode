import { describe, expect, it } from 'vitest';
import type { DayLog } from '../types';
import { adherence, bestStreak, dayScore, proteinOf, streak, weeklyAdherence } from './stats';

const day = (done: number, total = 4): DayLog => {
  const habits = Array.from({ length: total }, (_, i) => ({ id: `h${i}`, label: `H${i}` }));
  return { habits, supps: [], habitsDone: Object.fromEntries(habits.slice(0, done).map(h => [h.id, true])), suppsDone: {}, meals: [], waterMl: 0 };
};

describe('dayScore', () => {
  it('scores against the day\'s own snapshot', () => {
    expect(dayScore(day(3, 4))).toBe(0.75);
    expect(dayScore(undefined)).toBeNull();
    expect(dayScore(day(0, 0))).toBeNull();
  });
  it('ignores ticks for items no longer on that day', () => {
    const d = day(1, 2);
    d.habitsDone.deleted = true;
    expect(dayScore(d)).toBe(0.5);
  });
});

describe('adherence', () => {
  it('counts missed days as zero instead of skipping them', () => {
    const days = { '2026-12-21': day(4), '2026-12-19': day(4) }; // 20th missed
    expect(adherence(days, '2026-12-21', 3, '2026-12-19')).toBeCloseTo(2 / 3);
  });
  it('never looks before the first day', () => {
    const days = { '2026-12-21': day(4) };
    expect(adherence(days, '2026-12-21', 90, '2026-12-21')).toBe(1);
  });
});

describe('streaks', () => {
  const days = { '2026-12-17': day(4), '2026-12-18': day(4), '2026-12-19': day(1), '2026-12-20': day(4), '2026-12-21': day(4) };
  it('counts consecutive days at 80% or more', () => {
    expect(streak(days, '2026-12-21')).toBe(2);
    expect(bestStreak(days, '2026-12-17', '2026-12-21')).toBe(2);
  });
  it('keeps yesterday\'s streak alive until today is done', () => {
    const d = { ...days, '2026-12-21': day(0) };
    expect(streak(d, '2026-12-21')).toBe(1);
  });
});

describe('weeklyAdherence', () => {
  it('groups Monday-start weeks and skips days before starting', () => {
    const w = weeklyAdherence({ '2026-12-21': day(2) }, '2026-12-21', 2, '2026-12-21');
    expect(w).toEqual([{ weekStart: '2026-12-14', value: null }, { weekStart: '2026-12-21', value: 0.5 }]);
  });
});

it('sums protein safely', () => {
  const d = day(0);
  d.meals = [{ id: 'a', name: 'x', protein: 30 }, { id: 'b', name: 'y', protein: NaN }];
  expect(proteinOf(d)).toBe(30);
});
