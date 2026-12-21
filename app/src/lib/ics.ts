import type { ClockTime, ISODate } from '../types';

export interface CalendarItem { id: string; title: string; time: ClockTime }

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const stamp = (iso: ISODate, time: ClockTime) => `${iso.replace(/-/g, '')}T${time.replace(':', '')}00`;

/**
 * Daily repeating events with an alert at the start time. Times are "floating"
 * (no time zone), so they follow the phone's local time.
 */
export function buildICS(items: CalendarItem[], start: ISODate, now = new Date()): string {
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BeastMode//Reminders//EN', 'CALSCALE:GREGORIAN'];
  for (const it of items) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${it.id}@beastmode`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${stamp(start, it.time)}`,
      'DURATION:PT5M',
      'RRULE:FREQ=DAILY',
      `SUMMARY:${esc(it.title)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(it.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
