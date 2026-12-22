import {
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import { Database } from '../database.js';
import { ApiError } from '../http.js';
import { checkOperation, operationFields } from '../operation.js';

const createType = z.object({
  ...operationFields,
  name: z
    .string()
    .regex(/^[^\0\r\n\u2028\u2029]*$/u)
    .trim()
    .min(1)
    .refine((value) => Array.from(value).length <= 100),
  description: z
    .string()
    .refine(
      (value) => !value.includes('\0') && Array.from(value).length <= 2000,
    )
    .default(''),
  durationMinutes: z.int().min(5).max(480),
});
const ownerList = z.object({
  state: z.enum(['active', 'archived']).default('active'),
});
const typeId = z.object({ id: z.uuid() });

const publicFields =
  'id, version, name, description, duration_minutes AS "durationMinutes"';
const ownerFields = `${publicFields}, created_at AS "createdAt",
  updated_at AS "updatedAt", archived_at AS "archivedAt"`;

@Controller()
export class EventTypesController {
  constructor(@Inject(Database) private readonly db: Database) {}

  @Get('event-types')
  async catalog() {
    const { rows } = await this.db.pool.query(
      `SELECT ${publicFields} FROM event_types WHERE archived_at IS NULL ORDER BY created_at, id`,
    );
    return { items: rows };
  }

  @Get('owner/event-types')
  async list(@Query({ schema: ownerList }) query: z.infer<typeof ownerList>) {
    const { rows } = await this.db.pool.query(
      `SELECT ${ownerFields} FROM event_types WHERE (archived_at IS NULL) = $1 ORDER BY created_at, id`,
      [query.state === 'active'],
    );
    return { items: rows };
  }

  @Get('owner/event-types/:id')
  async details(@Param({ schema: typeId }) params: z.infer<typeof typeId>) {
    const { rows } = await this.db.pool.query(
      `SELECT ${ownerFields} FROM event_types WHERE id = $1`,
      [params.id],
    );
    if (!rows.length) throw new ApiError(404, 'NOT_FOUND');
    // Bookings will first exist in #28; #31 adds the archive count.
    return { ...rows[0], futureConfirmedCount: 0 };
  }

  @Post('owner/event-types')
  create(
    @Body({ schema: createType }) body: z.infer<typeof createType>,
    @Headers('x-operation-key') key?: string,
  ) {
    return this.db.write(async (client, now) => {
      checkOperation(body.firstSentAt, key, now);
      const { rows } = await client.query(
        `INSERT INTO event_types (name, description, duration_minutes, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $4) RETURNING ${ownerFields}`,
        [body.name, body.description, body.durationMinutes, now],
      );
      return rows[0];
    });
  }
}
