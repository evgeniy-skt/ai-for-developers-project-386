import { randomUUID } from 'node:crypto';
import type { startApi } from './api.js';

type Api = Awaited<ReturnType<typeof startApi>>;

export function managementKey(url: string) {
  // URL's throwing constructor includes the input in the test report.
  const parsed = URL.parse(url);
  if (
    parsed?.pathname !== '/booking/manage' ||
    !/^#[\w-]{43}$/.test(parsed.hash)
  )
    throw new Error('Invalid booking management URL');
  return parsed.hash.slice(1);
}

export async function createType(api: Api, durationMinutes = 60) {
  const { body } = await api.http
    .post('/api/v1/owner/event-types')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      name: 'Знакомство',
      description: 'Поговорим о целях',
      durationMinutes,
    })
    .expect(201);
  return body.data.id as string;
}

export const initialSlot = {
  startAt: '2026-01-12T07:00:00.000Z',
  endAt: '2026-01-12T08:00:00.000Z',
};

export function book(
  api: Api,
  eventTypeId: string,
  values: Record<string, unknown> = {},
) {
  return api.http
    .post('/api/v1/bookings')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      eventTypeId,
      eventTypeVersion: 1,
      ...initialSlot,
      guestName: '  Тестовый гость  ',
      ...values,
    });
}
