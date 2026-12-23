import { Temporal } from '@js-temporal/polyfill';
import type { Pool, PoolClient } from 'pg';
import { readSchedule } from '../schedule/schedule.js';

const windowDays = 14;

export async function readSlotSchedule(db: Pool | PoolClient, now: Date) {
  const instant = Temporal.Instant.fromEpochMilliseconds(now.getTime());
  // The owner's zone is part of the same snapshot and can shift today one day either way.
  const utc = instant.toZonedDateTimeISO('UTC').toPlainDate();
  const dates = Array.from({ length: windowDays + 2 }, (_, offset) =>
    utc.add({ days: offset - 1 }).toString(),
  );
  const { timeZone, minNoticeMinutes, week, exceptions } = await readSchedule(
    db,
    dates,
  );
  const today = instant.toZonedDateTimeISO(timeZone).toPlainDate();
  const days = Array.from({ length: windowDays }, (_, offset) => {
    const date = today.add({ days: offset });
    const localDate = date.toString();
    const exception = exceptions.find((item) => item.date === localDate);
    return {
      date,
      intervals: (exception ?? week[date.dayOfWeek - 1]).intervals,
    };
  });
  return {
    ownerTimeZone: timeZone,
    windowStartDate: today.toString(),
    windowEndDate: days.at(-1)!.date.toString(),
    minNoticeMinutes,
    days,
  };
}
