import { isDeepStrictEqual } from 'node:util';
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
import { readSchedule, replaceWeek } from './schedule.js';
import { scheduleChange, scheduleQuery } from './schedule.schema.js';

@Controller('owner/schedule')
export class ScheduleController {
  constructor(@Inject(Database) private readonly db: Database) {}

  @Get()
  async getSchedule(
    @Query({ schema: scheduleQuery }) _query: z.infer<typeof scheduleQuery>,
  ) {
    return { ...(await readSchedule(this.db.pool)), exceptions: [] };
  }

  @Patch()
  save(
    @Body({ schema: scheduleChange }) body: z.infer<typeof scheduleChange>,
    @Headers('x-operation-key') key?: string,
  ) {
    return this.db.write(async (client, now) => {
      checkOperation(body.firstSentAt, key, now);
      const current = await readSchedule(client);
      if (current.version !== body.version) {
        throw new ApiError(409, 'VERSION_CONFLICT', {
          current: { ...current, exceptions: [] },
        });
      }
      const { timeZone, minNoticeMinutes, week } = body;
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
      const changed =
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
      }
      return {
        version: changed ? current.version + 1 : current.version,
        timeZone,
        minNoticeMinutes,
        week,
        upsertExceptions: [],
        deleteDates: [],
      };
    });
  }
}
