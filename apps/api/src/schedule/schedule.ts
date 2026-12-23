import type { Pool, PoolClient } from 'pg';
import type { ScheduleException, Week } from './schedule.schema.js';

type ScheduleRow = {
  version: number;
  timeZone: string;
  minNoticeMinutes: number;
  day_of_week: number | null;
  date: string | null;
  start_minute: number | null;
  end_minute: number | null;
};

function formatTime(minutes: number) {
  const hour = String(Math.floor(minutes / 60)).padStart(2, '0');
  return `${hour}:${String(minutes % 60).padStart(2, '0')}`;
}

export function minutes(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

export async function readSchedule(
  db: Pool | PoolClient,
  dates: string[] = [],
) {
  // One snapshot keeps both sets of intervals consistent with their shared version.
  const { rows } = await db.query<ScheduleRow>(
    `SELECT version, time_zone AS "timeZone", min_notice_minutes AS "minNoticeMinutes",
            day_of_week, to_char(local_date, 'YYYY-MM-DD') AS date, start_minute, end_minute
       FROM calendar_settings LEFT JOIN (
         SELECT day_of_week, NULL::date AS local_date, start_minute, end_minute
           FROM weekly_intervals
         UNION ALL
         SELECT NULL, local_date, start_minute, end_minute
           FROM schedule_exceptions LEFT JOIN exception_intervals USING (local_date)
          WHERE local_date = ANY($1::date[])
       ) AS hours ON true
      WHERE id = 1 ORDER BY day_of_week, local_date, start_minute`,
    [dates],
  );
  const { version, timeZone, minNoticeMinutes } = rows[0];
  const week: Week = Array.from({ length: 7 }, (_, index) => ({
    dayOfWeek: index + 1,
    intervals: [],
  }));
  const exceptions: ScheduleException[] = [];
  for (const { day_of_week, date, start_minute, end_minute } of rows) {
    if (date && exceptions.at(-1)?.date !== date) {
      exceptions.push({ date, intervals: [] });
    }
    if (start_minute === null || end_minute === null) continue;
    const day = day_of_week ? week[day_of_week - 1] : exceptions.at(-1)!;
    day.intervals.push({
      start: formatTime(start_minute),
      end: formatTime(end_minute),
    });
  }
  return { version, timeZone, minNoticeMinutes, week, exceptions };
}

export async function insertExceptions(
  client: PoolClient,
  exceptions: ScheduleException[],
) {
  await client.query(
    'INSERT INTO schedule_exceptions (local_date) SELECT unnest($1::date[])',
    [exceptions.map(({ date }) => date)],
  );
  const rows = exceptions.flatMap(({ date, intervals }) =>
    intervals.map(({ start, end }) => ({
      local_date: date,
      start_minute: minutes(start),
      end_minute: minutes(end),
    })),
  );
  await client.query(
    `INSERT INTO exception_intervals (local_date, start_minute, end_minute)
     SELECT local_date, start_minute, end_minute
       FROM jsonb_to_recordset($1) AS i(local_date date, start_minute int, end_minute int)`,
    [JSON.stringify(rows)],
  );
}

export async function replaceWeek(client: PoolClient, week: Week) {
  const rows = week.flatMap(({ dayOfWeek, intervals }) =>
    intervals.map(({ start, end }) => ({
      day_of_week: dayOfWeek,
      start_minute: minutes(start),
      end_minute: minutes(end),
    })),
  );
  await client.query('DELETE FROM weekly_intervals');
  await client.query(
    `INSERT INTO weekly_intervals (day_of_week, start_minute, end_minute)
     SELECT day_of_week, start_minute, end_minute
       FROM jsonb_to_recordset($1) AS i(day_of_week int, start_minute int, end_minute int)`,
    [JSON.stringify(rows)],
  );
}
