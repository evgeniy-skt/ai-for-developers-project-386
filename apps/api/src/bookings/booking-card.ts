import type { Pool, PoolClient } from 'pg';
import { ApiError } from '../http.js';

type Booking = {
  id: string;
  version: number;
  eventTypeId: string;
  name: string;
  description: string;
  archivedAt: Date | null;
  startAt: Date;
  endAt: Date;
  status: 'confirmed' | 'cancelled';
  guestName: string;
  guestEmail: string | null;
  guestPhone: string | null;
  createdAt: Date;
  updatedAt: Date;
  cancelledAt: Date | null;
  cancelledBy: 'guest' | 'owner' | null;
  ownerTimeZone: string;
};

function allowedActions(booking: Booking, now: Date) {
  if (booking.status === 'cancelled' || now >= booking.endAt) return [];
  if (now >= booking.startAt) return ['cancel'];
  return ['editGuest', 'reschedule', 'cancel'];
}

export async function readBooking(
  db: Pool | PoolClient,
  access: { id: string } | { hash: Buffer },
  now: Date,
) {
  const byId = 'id' in access;
  const { rows } = await db.query<Booking>(
    `SELECT b.id, b.version, b.event_type_id AS "eventTypeId",
       e.name, e.description, e.archived_at AS "archivedAt",
       b.start_at AS "startAt", b.end_at AS "endAt", b.status,
       b.guest_name AS "guestName", b.guest_email AS "guestEmail", b.guest_phone AS "guestPhone",
       b.created_at AS "createdAt", b.updated_at AS "updatedAt",
       b.cancelled_at AS "cancelledAt", b.cancelled_by AS "cancelledBy",
       c.time_zone AS "ownerTimeZone"
     FROM bookings b JOIN event_types e ON b.event_type_id = e.id
       CROSS JOIN calendar_settings c
     WHERE ${byId ? 'b.id' : 'b.management_key_hash'} = $1
       AND COALESCE(b.cancelled_at, b.end_at) > $2::timestamptz - interval '168 hours'`,
    [byId ? access.id : access.hash, now],
  );
  const booking = rows[0];
  if (!booking) throw new ApiError(404, 'NOT_FOUND');
  const { name, description, archivedAt, ...details } = booking;
  return {
    ...details,
    eventType: { name, description, archivedAt },
    allowedActions: allowedActions(booking, now),
    reschedules: [],
    notifications: { guest: booking.guestEmail ? 'sending' : 'no_email' },
  };
}
