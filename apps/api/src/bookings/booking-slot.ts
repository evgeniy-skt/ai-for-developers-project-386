import type { PoolClient } from 'pg';
import { readActiveEventType } from '../event-types/event-type.js';
import { ApiError } from '../http.js';
import { freeSlots } from '../slots/free-slots.js';
import { readScheduledSlots } from '../slots/scheduled-slots.js';

type Selection = {
  eventTypeId: string;
  eventTypeVersion: number;
  startAt: string;
  endAt: string;
};

export async function bookingSlot(
  client: PoolClient,
  now: Date,
  selection: Selection,
) {
  const eventType = await readActiveEventType(client, selection.eventTypeId);
  const { slots } = await readScheduledSlots(
    client,
    now,
    eventType.durationMinutes,
  );
  const start = Date.parse(selection.startAt);
  const slot = slots.find(({ startAt }) => startAt.getTime() === start);
  if (!slot) throw new ApiError(409, 'SLOT_UNAVAILABLE');
  if (!(await freeSlots(client, [slot])).length)
    throw new ApiError(409, 'SLOT_TAKEN');
  if (
    eventType.version !== selection.eventTypeVersion ||
    slot.endAt.getTime() !== Date.parse(selection.endAt)
  ) {
    throw new ApiError(409, 'EVENT_TYPE_CHANGED', {
      current: { eventType, slot },
    });
  }
  return slot;
}
