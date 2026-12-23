import { isDeepStrictEqual } from 'node:util';
import { Temporal } from '@js-temporal/polyfill';
import {
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Patch,
  Query,
} from '@nestjs/common';
import type { z } from 'zod';
import { Database } from '../database.js';
import { ApiError } from '../http.js';
import { checkOperation } from '../operation.js';
import { insertExceptions, readSchedule, replaceWeek } from './schedule.js';
import { scheduleChange, scheduleQuery } from './schedule.schema.js';

@Controller('owner/schedule')
export class ScheduleController {
  constructor(@Inject(Database) private readonly db: Database) {}

  @Get()
  async getSchedule(
    @Query({ schema: scheduleQuery }) query: z.infer<typeof scheduleQuery>,
  ) {
    const month = Temporal.PlainYearMonth.from(query.month);
    const dates = Array.from({ length: month.daysInMonth }, (_, i) =>
      month.toPlainDate({ day: i + 1 }).toString(),
    );
    return readSchedule(this.db.pool, dates);
  }

  @Patch()
  save(
    @Body({ schema: scheduleChange }) body: z.infer<typeof scheduleChange>,
    @Headers('x-operation-key') key?: string,
  ) {
    return this.db.write(async (client, now) => {
      checkOperation(body.firstSentAt, key, now);
      const {
        timeZone,
        minNoticeMinutes,
        week,
        upsertExceptions,
        deleteDates,
      } = body;
      const dates = [
        ...upsertExceptions.map(({ date }) => date),
        ...deleteDates,
      ];
      const current = await readSchedule(client, dates);
      if (current.version !== body.version) {
        throw new ApiError(409, 'VERSION_CONFLICT', { current });
      }
      const zoneChanged = timeZone !== current.timeZone;
      if (zoneChanged) {
        // Intl also resolves abbreviations like PST that are absent from tzdata.
        const zone = await client.query(
          'SELECT 1 FROM pg_timezone_names WHERE name = $1',
          [timeZone],
        );
        if (!zone.rowCount) {
          throw new ApiError(422, 'VALIDATION_ERROR', {
            fields: { timeZone: 'INVALID_VALUE' },
          });
        }
      }
      const weekChanged = !isDeepStrictEqual(week, current.week);
      const previous = new Map(
        current.exceptions.map((item) => [item.date, item]),
      );
      const replacements = upsertExceptions.filter(
        (item) => !isDeepStrictEqual(previous.get(item.date), item),
      );
      const removals = deleteDates.filter((date) => previous.has(date));
      const changed =
        replacements.length > 0 ||
        removals.length > 0 ||
        weekChanged ||
        zoneChanged ||
        minNoticeMinutes !== current.minNoticeMinutes;
      if (changed) {
        await client.query(
          `UPDATE calendar_settings
              SET time_zone = $1, min_notice_minutes = $2, version = version + 1
            WHERE id = 1`,
          [timeZone, minNoticeMinutes],
        );
        if (weekChanged) await replaceWeek(client, week);
        if (replacements.length || removals.length) {
          await client.query(
            'DELETE FROM schedule_exceptions WHERE local_date = ANY($1::date[])',
            [[...removals, ...replacements.map(({ date }) => date)]],
          );
          if (replacements.length) await insertExceptions(client, replacements);
        }
      }
      return {
        version: changed ? current.version + 1 : current.version,
        timeZone,
        minNoticeMinutes,
        week,
        upsertExceptions,
        deleteDates,
      };
    });
  }
}
