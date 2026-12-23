import { randomUUID } from 'node:crypto';
import { startApi } from './support/api.js';
import {
  book,
  createType,
  initialSlot,
  managementKey,
} from './support/bookings.js';

async function overrideHours(
  api: Awaited<ReturnType<typeof startApi>>,
  intervals: { start: string; end: string }[],
) {
  const schedule = await api.http.get('/api/v1/owner/schedule?month=2026-01');
  const { version, week, timeZone, minNoticeMinutes } = schedule.body.data;
  await api.http
    .patch('/api/v1/owner/schedule')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      version,
      week,
      timeZone,
      minNoticeMinutes,
      upsertExceptions: [{ date: '2026-01-12', intervals }],
      deleteDates: [],
    })
    .expect(200);
}

it('keeps a confirmed meeting but blocks new bookings when its date becomes a day off', async () => {
  const api = await startApi();
  const eventTypeId = await createType(api);
  const created = await book(api, eventTypeId).expect(201);
  const key = managementKey(created.body.data.managementUrl);
  const adjacent = {
    startAt: initialSlot.endAt,
    endAt: '2026-01-12T09:00:00.000Z',
  };
  const slots = async () => {
    const { body } = await api.http
      .get('/api/v1/slots')
      .query({ eventTypeId })
      .expect(200);
    return body.data.slots;
  };
  expect(await slots()).toContainEqual(adjacent);
  await overrideHours(api, []);
  expect(await slots()).not.toContainEqual(adjacent);
  const rejected = await book(api, eventTypeId, adjacent);
  expect(rejected.status).toBe(409);
  expect(rejected.body.error.code).toBe('SLOT_UNAVAILABLE');
  const { body } = await api.http
    .get('/api/v1/guest/booking')
    .set('Authorization', `Bearer ${key}`)
    .expect(200);
  expect(body.data.id).toBe(created.body.data.booking.id);
  expect(body.data.status).toBe('confirmed');
  expect(body.data.startAt).toBe(initialSlot.startAt);
  expect(body.data.endAt).toBe(initialSlot.endAt);
});

it('rechecks a date override added after the guest chose a time', async () => {
  const api = await startApi();
  const eventTypeId = await createType(api);
  const grid = await api.http.get('/api/v1/slots').query({ eventTypeId });
  expect(grid.body.data.slots[0]).toEqual(initialSlot);
  await overrideHours(api, [{ start: '10:15', end: '11:15' }]);
  const stale = await book(api, eventTypeId);
  expect(stale.status).toBe(409);
  expect(stale.body.error.code).toBe('SLOT_UNAVAILABLE');
  const valid = await book(api, eventTypeId, {
    startAt: '2026-01-12T07:15:00Z',
    endAt: '2026-01-12T08:15:00Z',
  });
  expect(valid.status).toBe(201);
});

it('rechecks the window, grid, closing time and current terms before confirming', async () => {
  const api = await startApi();
  const id = await createType(api);
  for (const [startAt, endAt] of [
    ['2026-01-26T07:00:00Z', '2026-01-26T08:00:00Z'],
    ['2026-01-12T07:15:00Z', '2026-01-12T08:15:00Z'],
    ['2026-01-12T14:30:00Z', '2026-01-12T15:30:00Z'],
    ['2026-01-17T07:00:00Z', '2026-01-17T08:00:00Z'],
  ]) {
    const result = await book(api, id, { startAt, endAt });
    expect(result.status).toBe(409);
    expect(result.body.error.code).toBe('SLOT_UNAVAILABLE');
  }
  const invalid = await book(api, id, { endAt: initialSlot.startAt });
  expect(invalid.status).toBe(422);
  expect(invalid.body.error.fields.endAt).toBe('INVALID_VALUE');
  for (const mismatch of [
    { endAt: '2026-01-12T07:30:00Z' },
    { eventTypeVersion: 2 },
  ]) {
    const result = await book(api, id, mismatch);
    expect(result.status).toBe(409);
    expect(result.body.error.code).toBe('EVENT_TYPE_CHANGED');
    expect(result.body.error.current).toEqual({
      eventType: {
        id,
        name: 'Знакомство',
        description: 'Поговорим о целях',
        durationMinutes: 60,
        version: 1,
      },
      slot: initialSlot,
    });
  }
  expect((await book(api, id)).status).toBe(201);
  const busy = await book(api, id, { eventTypeVersion: 2 });
  expect(busy.body.error.code).toBe('SLOT_TAKEN');
  await api.db.query('UPDATE event_types SET archived_at = $1 WHERE id = $2', [
    api.now,
    id,
  ]);
  const archived = await book(api, id);
  expect(archived.status).toBe(409);
  expect(archived.body.error.code).toBe('EVENT_TYPE_ARCHIVED');
});

it('removes all overlapping starts for every type, keeping adjacent meetings and other dates', async () => {
  const api = await startApi('2026-01-12T05:00:00Z');
  const hour = await createType(api);
  const halfHour = await createType(api, 30);
  expect((await book(api, hour)).status).toBe(201);
  async function starts(eventTypeId: string) {
    const { body } = await api.http
      .get('/api/v1/slots')
      .query({ eventTypeId })
      .expect(200);
    return body.data.slots.map((slot: { startAt: string }) =>
      slot.startAt.slice(5, 16),
    );
  }
  const times = await starts(hour);
  expect(times.slice(0, 3)).toEqual([
    '01-12T06:00',
    '01-12T08:00',
    '01-12T08:30',
  ]);
  expect(times).toContain('01-13T07:00');
  expect((await starts(halfHour)).slice(0, 3)).toEqual([
    '01-12T06:00',
    '01-12T06:30',
    '01-12T08:00',
  ]);
  const adjacent = await book(api, halfHour, {
    startAt: initialSlot.endAt,
    endAt: '2026-01-12T08:30:00Z',
    guestEmail: ' ',
    guestPhone: null,
  });
  expect(adjacent.status).toBe(201);
  expect(adjacent.body.data.booking.guestEmail === null).toBe(true);
  expect((await starts(hour)).slice(0, 2)).toEqual([
    '01-12T06:00',
    '01-12T08:30',
  ]);
});

it('reports invalid fields together, trims name and email and stores a valid international phone', async () => {
  const api = await startApi();
  const id = await createType(api);
  const name = 'Я'.repeat(100);
  const email = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(49)}.example.com`;
  expect(email.length).toBe(254);
  for (const [guestName, guestEmail, guestPhone] of [
    [undefined, 'no-domain', '1 (202) 555-0100'],
    ['  ', 'missing@', '+999123456789'],
    [name + 'я', email.replace('.example.com', 'd.example.com'), '+1 123'],
    ['a\nb', 'a@b..com', '+12025550100 ext. 1'],
    ['\nТест', 'test\0@example.com', '+1/202/555/0100'],
  ]) {
    const response = await book(api, id, { guestName, guestEmail, guestPhone });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.fields).toEqual({
      guestEmail: 'INVALID_EMAIL',
      guestName: 'INVALID_VALUE',
      guestPhone: 'INVALID_PHONE',
    });
  }
  const result = await book(api, id, {
    guestName: ` ${name} `,
    guestEmail: ` ${email} `,
    guestPhone: ' +1 (202) 555-0100 ',
  });
  expect(result.status).toBe(201);
  const { booking } = result.body.data;
  expect(booking.guestName === name).toBe(true);
  expect(booking.guestEmail === email).toBe(true);
  expect(booking.guestPhone === '+12025550100').toBe(true);
  const next = await book(api, id, {
    startAt: initialSlot.endAt,
    endAt: '2026-01-12T09:00:00Z',
    guestName: 'Я',
    guestEmail: ' Guest@Example.com ',
    guestPhone: ' ',
  });
  expect(next.status).toBe(201);
  expect(next.body.data.booking.guestEmail === 'Guest@Example.com').toBe(true);
  expect(next.body.data.booking.guestPhone === null).toBe(true);
});

it('confirms by name alone and returns a private link to the new booking', async () => {
  const api = await startApi();
  const eventTypeId = await createType(api);
  const response = await book(api, eventTypeId);
  expect(response.status).toBe(201);
  expect(response.headers['cache-control']).toBe('no-store');
  const { booking, managementUrl } = response.body.data;
  expect(
    /^http:\/\/127\.0\.0\.1:5173\/booking\/manage#[\w-]{43}$/.test(
      managementUrl,
    ),
  ).toBe(true);
  expect(Object.keys(response.body.data).sort()).toEqual([
    'booking',
    'managementUrl',
  ]);
  expect(booking.guestName === 'Тестовый гость').toBe(true);
  expect(booking.guestEmail === null && booking.guestPhone === null).toBe(true);
  expect(booking.id).toMatch(/^[a-f0-9-]{36}$/);
  expect(booking.eventTypeId).toBe(eventTypeId);
  expect(booking.version).toBe(1);
  expect(booking.status).toBe('confirmed');
  expect(booking.startAt).toBe(initialSlot.startAt);
  expect(booking.endAt).toBe(initialSlot.endAt);
  expect(booking.createdAt).toBe(api.now);
  expect(booking.updatedAt).toBe(api.now);
  expect(booking.cancelledAt).toBeNull();
  expect(booking.cancelledBy).toBeNull();
  expect(booking.ownerTimeZone).toBe('Europe/Moscow');
  expect(booking.eventType).toEqual({
    name: 'Знакомство',
    description: 'Поговорим о целях',
    archivedAt: null,
  });
  expect(booking.allowedActions).toEqual(['editGuest', 'reschedule', 'cancel']);
  expect(booking.reschedules).toEqual([]);
  expect(booking.notifications).toEqual({ guest: 'no_email' });
});
