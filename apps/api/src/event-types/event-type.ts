import type { Pool, PoolClient } from 'pg';
import { ApiError } from '../http.js';

export const publicFields =
  'id, version, name, description, duration_minutes AS "durationMinutes"';

export type EventType = {
  id: string;
  version: number;
  name: string;
  description: string;
  durationMinutes: number;
};

export async function readActiveEventType(db: Pool | PoolClient, id: string) {
  const { rows } = await db.query<EventType & { archived: boolean }>(
    `SELECT ${publicFields}, archived_at IS NOT NULL AS archived FROM event_types WHERE id = $1`,
    [id],
  );
  if (!rows.length) throw new ApiError(404, 'NOT_FOUND');
  const { archived, ...eventType } = rows[0];
  if (archived) throw new ApiError(409, 'EVENT_TYPE_ARCHIVED');
  return eventType;
}
