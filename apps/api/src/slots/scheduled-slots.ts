import type { Temporal } from '@js-temporal/polyfill';
import type { Pool, PoolClient } from 'pg';
import { minutes } from '../schedule/schedule.js';
import { readSlotSchedule } from './slot-schedule.js';

export type Slot = { startAt: Date; endAt: Date };

function dayClock(date: Temporal.PlainDate, zone: string) {
  const start = date.toZonedDateTime(zone);
  if (start.hoursInDay === 24 && start.toPlainDate().equals(date)) {
    return (minute: number) => start.epochMilliseconds + minute * 60_000;
  }
  const midnight = date.toPlainDateTime();
  return (minute: number, closing = false) => {
    const local = midnight.add({ minutes: minute });
    const instant = local.toZonedDateTime(zone, { disambiguation: 'earlier' });
    if (instant.toPlainDateTime().equals(local))
      return instant.epochMilliseconds;
    // A closing time in the gap cannot extend working hours past the jump.
    if (closing)
      return instant.getTimeZoneTransition('next')!.epochMilliseconds;
    return null;
  };
}

export async function readScheduledSlots(
  db: Pool | PoolClient,
  now: Date,
  durationMinutes: number,
) {
  const { days, ...window } = await readSlotSchedule(db, now);
  const earliest = now.getTime() + window.minNoticeMinutes * 60_000;
  const slots: Slot[] = [];
  for (const { date, intervals } of days) {
    const instant = dayClock(date, window.ownerTimeZone);
    for (const { start, end } of intervals) {
      const last = minutes(end);
      const closing = instant(last, true)!;
      for (let minute = minutes(start); minute < last; minute += 30) {
        const startAt = instant(minute);
        if (startAt === null || startAt < earliest) continue;
        const endAt = startAt + durationMinutes * 60_000;
        if (endAt > closing) break;
        slots.push({ startAt: new Date(startAt), endAt: new Date(endAt) });
      }
    }
  }
  return { ...window, slots };
}
