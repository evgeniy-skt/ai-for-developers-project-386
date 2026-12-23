import { Controller, Get, Inject, Query } from '@nestjs/common';
import { z } from 'zod';
import { Clock, Database } from '../database.js';
import { readActiveEventType } from '../event-types/event-type.js';
import { ApiSnapshot } from '../http.js';
import { freeSlots } from './free-slots.js';
import { readScheduledSlots } from './scheduled-slots.js';

const slotsQuery = z.object({ eventTypeId: z.uuid() });

@Controller('slots')
export class SlotsController {
  constructor(
    @Inject(Database) private readonly db: Database,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  @Get()
  async list(@Query({ schema: slotsQuery }) query: z.infer<typeof slotsQuery>) {
    const eventType = await readActiveEventType(
      this.db.pool,
      query.eventTypeId,
    );
    const now = this.clock.now();
    const grid = await readScheduledSlots(
      this.db.pool,
      now,
      eventType.durationMinutes,
    );
    const slots = await freeSlots(this.db.pool, grid.slots);
    return new ApiSnapshot(now, { eventType, ...grid, slots });
  }
}
