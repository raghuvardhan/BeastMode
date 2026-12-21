import { describe, expect, it } from 'vitest';
import { buildICS } from './ics';

describe('buildICS', () => {
  const ics = buildICS([{ id: 'h-1', title: 'Read, 20 min; quietly', time: '21:30' }], '2026-12-21', new Date('2026-12-21T10:00:00Z'));
  it('creates a daily event with an alert at local time', () => {
    expect(ics).toContain('DTSTART:20261221T213000');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('TRIGGER:PT0M');
    expect(ics).toContain('UID:h-1@beastmode');
  });
  it('escapes text and uses CRLF line endings', () => {
    expect(ics).toContain('SUMMARY:Read\\, 20 min\\; quietly');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });
});
