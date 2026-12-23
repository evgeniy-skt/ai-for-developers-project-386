import type { Pool, PoolClient } from 'pg';
import type { Slot } from './scheduled-slots.js';

export async function freeSlots(db: Pool | PoolClient, slots: Slot[]) {
  if (!slots.length) return [];
  const { rows } = await db.query<Slot>(
    `SELECT start_at AS "startAt", end_at AS "endAt" FROM bookings
     WHERE status = 'confirmed'
       AND tstzrange(start_at, end_at, '[)') && tstzrange($1, $2, '[)')
     ORDER BY start_at`,
    [slots[0].startAt, slots.at(-1)!.endAt],
  );
  // Both lists are chronological, so a past meeting cannot block a later start.
  let index = 0;
  return slots.filter(({ startAt, endAt }) => {
    while (index < rows.length && rows[index].endAt <= startAt) index++;
    return index === rows.length || endAt <= rows[index].startAt;
  });
}
