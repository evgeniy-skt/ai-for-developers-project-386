import { Body, Controller, Get, Headers, Inject, Post } from '@nestjs/common';
import { z } from 'zod';
import { Clock, Database } from '../database.js';
import { ApiSnapshot } from '../http.js';
import { checkOperation, operationFields } from '../operation.js';
import { SETTINGS, type Settings } from '../settings.js';
import { readBooking } from './booking-card.js';
import { bookingSlot } from './booking-slot.js';
import { guestDetails } from './guest-details.js';
import { guestAccess, managementLink } from './management.js';

const instant = z.iso
  .datetime()
  .refine((value) => !/\.\d{3}\d*[1-9]/.test(value));
const createBooking = z
  .object({
    ...operationFields,
    eventTypeId: z.uuid(),
    eventTypeVersion: z.int().positive(),
    startAt: instant,
    endAt: instant,
    ...guestDetails,
  })
  .refine(({ startAt, endAt }) => Date.parse(startAt) < Date.parse(endAt), {
    path: ['endAt'],
  });

@Controller()
export class BookingsController {
  constructor(
    @Inject(Database) private readonly db: Database,
    @Inject(Clock) private readonly clock: Clock,
    @Inject(SETTINGS) private readonly settings: Settings,
  ) {}

  @Get('guest/booking')
  async guest(@Headers('authorization') authorization?: string) {
    const now = this.clock.now();
    const booking = await readBooking(
      this.db.pool,
      guestAccess(authorization),
      now,
    );
    return new ApiSnapshot(now, booking);
  }

  @Post('bookings')
  create(
    @Body({ schema: createBooking }) body: z.infer<typeof createBooking>,
    @Headers('x-operation-key') key?: string,
  ) {
    return this.db.write(async (client, now) => {
      checkOperation(body.firstSentAt, key, now);
      const { startAt, endAt } = await bookingSlot(client, now, body);
      const { managementUrl, hash } = managementLink(this.settings.WEB_ORIGIN);
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO bookings (event_type_id, start_at, end_at, guest_name,
            guest_email, guest_phone, management_key_hash, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8) RETURNING id`,
        [
          body.eventTypeId,
          startAt,
          endAt,
          body.guestName,
          body.guestEmail,
          body.guestPhone,
          hash,
          now,
        ],
      );
      return {
        booking: await readBooking(client, rows[0], now),
        managementUrl,
      };
    });
  }
}
