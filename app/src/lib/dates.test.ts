import { describe, expect, it } from 'vitest';
import { addDays, atClock, daysBetween, isClock, toISO, weekdayMon } from './dates';

describe('dates', () => {
  it('uses the local calendar day, not UTC', () => {
    // 00:30 local time must still be "today" locally whatever the UTC date is.
    const d = new Date(2026, 11, 21, 0, 30);
    expect(toISO(d)).toBe('2026-12-21');
    const late = new Date(2026, 11, 21, 23, 59);
    expect(toISO(late)).toBe('2026-12-21');
  });
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('counts whole days', () => {
    expect(daysBetween('2026-12-01', '2026-12-21')).toBe(20);
    expect(daysBetween('2026-12-21', '2026-12-01')).toBe(-20);
  });
  it('treats Monday as the first weekday', () => {
    expect(weekdayMon('2026-12-21')).toBe(0); // Monday
    expect(weekdayMon('2026-12-27')).toBe(6); // Sunday
  });
  it('validates and places clock times', () => {
    expect(isClock('07:30')).toBe(true);
    expect(isClock('24:00')).toBe(false);
    expect(atClock('2026-12-21', '07:30').getHours()).toBe(7);
  });
});
