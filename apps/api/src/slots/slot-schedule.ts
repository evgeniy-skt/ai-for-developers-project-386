import { Temporal } from '@js-temporal/polyfill';
import type { Pool, PoolClient } from 'pg';
import { readSchedule } from '../schedule/schedule.js';

export async function readSlotSchedule(db: Pool | PoolClient, now: Date) {
  const { timeZone, minNoticeMinutes, week } = await readSchedule(db);
  const today = Temporal.Instant.fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate();
  const days = Array.from({ length: 14 }, (_, offset) => {
    const date = today.add({ days: offset });
    return { date, intervals: week[date.dayOfWeek - 1].intervals };
  });
  return {
    ownerTimeZone: timeZone,
    windowStartDate: today.toString(),
    windowEndDate: days.at(-1)!.date.toString(),
    minNoticeMinutes,
    days,
  };
}
