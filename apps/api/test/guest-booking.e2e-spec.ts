import { randomBytes, randomUUID } from 'node:crypto';
import { format, isDeepStrictEqual } from 'node:util';
import { onTestFinished, vi } from 'vitest';
import { startApi } from './support/api.js';
import {
  book,
  createType,
  initialSlot,
  managementKey,
} from './support/bookings.js';

const path = '/api/v1/guest/booking';

it('keeps form data and the management link out of API logs on success and refusal', async () => {
  const api = await startApi();
  const id = await createType(api);
  const lines: string[] = [];
  for (const method of ['debug', 'info', 'warn', 'log', 'error'] as const) {
    const spy = vi.spyOn(console, method).mockImplementation((...args) => {
      lines.push(format(...args));
    });
    onTestFinished(() => spy.mockRestore());
  }
  const guestName = `Тест ${randomUUID()}`;
  const guestEmail = `${randomUUID()}@example.com`;
  const created = await book(api, id, { guestName, guestEmail });
  const key = managementKey(created.body.data.managementUrl);
  const read = await api.http.get(path).set('Authorization', `Bearer ${key}`);
  expect(read.status).toBe(200);
  const invalid = await book(api, id, {
    guestName,
    guestEmail,
    guestPhone: '123',
  });
  expect(invalid.status).toBe(422);
  const forbidden = [key, 'booking/manage#', 'Bearer ', guestName, guestEmail];
  expect(
    lines.some((line) => forbidden.some((value) => line.includes(value))),
  ).toBe(false);
});

it('keeps the original interval by private link across schedule changes and restarts', async () => {
  const api = await startApi();
  const id = await createType(api);
  const first = await book(api, id, { guestEmail: 'guest@example.com' });
  const second = await book(api, id, {
    startAt: initialSlot.endAt,
    endAt: '2026-01-12T09:00:00Z',
    guestName: 'Другой гость',
    guestEmail: 'guest@example.com',
  });
  const key = managementKey(first.body.data.managementUrl);
  const otherKey = managementKey(second.body.data.managementUrl);
  expect(key !== otherKey).toBe(true);
  await api.http
    .patch('/api/v1/owner/schedule')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      version: 1,
      timeZone: 'Asia/Kathmandu',
      minNoticeMinutes: 120,
      week: [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
        dayOfWeek,
        intervals: [],
      })),
      upsertExceptions: [],
      deleteDates: [],
    })
    .expect(200);
  await api.restart();
  const read = () => api.http.get(path).set('Authorization', `Bearer ${key}`);
  const result = await read();
  expect(result.status).toBe(200);
  expect(result.headers['cache-control']).toBe('no-store');
  const booking = result.body.data;
  expect(booking.id).toBe(first.body.data.booking.id);
  expect(booking.guestName === 'Тестовый гость').toBe(true);
  expect(booking.guestEmail === 'guest@example.com').toBe(true);
  expect(booking.ownerTimeZone).toBe('Asia/Kathmandu');
  expect(booking.startAt).toBe(initialSlot.startAt);
  expect(booking.endAt).toBe(initialSlot.endAt);
  expect(booking.version).toBe(1);
  expect(result.text.includes(key) || result.text.includes(otherKey)).toBe(
    false,
  );
  expect(Object.keys(booking.notifications)).toEqual(['guest']);
  const other = await api.http
    .get(path)
    .set('Authorization', `Bearer ${otherKey}`);
  expect(other.body.data.id).toBe(second.body.data.booking.id);
  expect(other.body.data.guestName === 'Другой гость').toBe(true);
  api.setTime(initialSlot.startAt);
  expect((await read()).body.data.allowedActions).toEqual(['cancel']);
  api.setTime(initialSlot.endAt);
  expect((await read()).body.data.allowedActions).toEqual([]);
  api.setTime('2026-01-19T07:59:59.999Z');
  expect((await read()).status).toBe(200);
  api.setTime('2026-01-19T08:00:00Z');
  expect((await read()).status).toBe(404);
});

it('reveals nothing without the exact bearer credential', async () => {
  const api = await startApi();
  const created = await book(api, await createType(api));
  const key = managementKey(created.body.data.managementUrl);
  for (const header of [
    undefined,
    key,
    `Basic ${key}`,
    `Bearer ${key}x`,
    `Bearer ${created.body.data.booking.id}`,
    `Bearer ${randomBytes(32).toString('base64url')}`,
  ]) {
    const request = api.http.get(path);
    if (header) request.set('Authorization', header);
    const result = await request;
    expect(result.status).toBe(404);
    expect(result.headers['cache-control']).toBe('no-store');
    expect(
      isDeepStrictEqual(result.body, {
        serverNow: api.now,
        error: { code: 'NOT_FOUND' },
      }),
    ).toBe(true);
  }
});
