import type { Pool, PoolClient } from 'pg';
import type { Week } from './schedule.schema.js';

type ScheduleRow = {
  version: number;
  timeZone: string;
  minNoticeMinutes: number;
  day_of_week: number | null;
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

export async function readSchedule(db: Pool | PoolClient) {
  // One snapshot keeps the week and its version consistent during concurrent edits.
  const { rows } = await db.query<ScheduleRow>(
    `SELECT version, time_zone AS "timeZone", min_notice_minutes AS "minNoticeMinutes",
            day_of_week, start_minute, end_minute
       FROM calendar_settings LEFT JOIN weekly_intervals ON true
      WHERE id = 1 ORDER BY day_of_week, start_minute`,
  );
  const { version, timeZone, minNoticeMinutes } = rows[0];
  const week: Week = Array.from({ length: 7 }, (_, index) => ({
    dayOfWeek: index + 1,
    intervals: [],
  }));
  for (const { day_of_week, start_minute, end_minute } of rows) {
    if (day_of_week === null || start_minute === null || end_minute === null)
      continue;
    week[day_of_week - 1].intervals.push({
      start: formatTime(start_minute),
      end: formatTime(end_minute),
    });
  }
  return { version, timeZone, minNoticeMinutes, week };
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
