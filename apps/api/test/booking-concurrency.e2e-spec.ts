import { randomBytes } from 'node:crypto';
import { startApi } from './support/api.js';
import { book, createType, initialSlot } from './support/bookings.js';
import { holdCalendar } from './support/calendar-lock.js';

const overlappingSlot = {
  startAt: '2026-01-12T07:30:00.000Z',
  endAt: '2026-01-12T08:30:00.000Z',
};

it.each([
  ['2026-01-12T06:00:01.000Z', 409, 'SLOT_UNAVAILABLE'],
  ['2026-01-12T08:00:00.000Z', 410, 'ATTEMPT_EXPIRED'],
] as const)(
  'checks the deadline after waiting for the calendar lock (%s)',
  async (now, status, code) => {
    const api = await startApi();
    const id = await createType(api);
    const lock = await holdCalendar(api.db);
    const slot =
      status === 410
        ? { startAt: '2026-01-12T10:00:00Z', endAt: '2026-01-12T11:00:00Z' }
        : initialSlot;
    const pending = book(api, id, slot).then((response) => response);
    try {
      await lock.waitForWriters(1);
      api.setTime(now);
    } finally {
      await lock.release();
    }
    const response = await pending;
    expect(response.status).toBe(status);
    expect(response.body.error.code).toBe(code);
    expect((await api.db.query('SELECT id FROM bookings')).rowCount).toBe(0);
  },
);

it.each(['earlier', 'later'])(
  'only confirms the first writer (%s start first)',
  async (order) => {
    const api = await startApi();
    const first = await createType(api);
    const other = await createType(api);
    const [winner, loser] =
      order === 'earlier'
        ? [initialSlot, overlappingSlot]
        : [overlappingSlot, initialSlot];
    const lock = await holdCalendar(api.db);
    const one = book(api, first, winner).then((response) => response);
    let two;
    try {
      await lock.waitForWriters(1);
      two = book(api, other, loser).then((response) => response);
      await lock.waitForWriters(2);
    } finally {
      await lock.release();
    }
    const [saved, rejected] = await Promise.all([one, two]);
    expect(saved.status).toBe(201);
    expect(rejected.status).toBe(409);
    expect(rejected.body.error.code).toBe('SLOT_TAKEN');
    expect(rejected.body.data === undefined).toBe(true);
    const { rows } = await api.db.query(
      `SELECT version, event_type_id, start_at, end_at FROM bookings WHERE status = 'confirmed'`,
    );
    expect(rows).toEqual([
      {
        version: 1,
        event_type_id: first,
        start_at: new Date(winner.startAt),
        end_at: new Date(winner.endAt),
      },
    ]);
  },
);

it('PostgreSQL excludes overlapping confirmed intervals across types even on direct writes', async () => {
  const api = await startApi();
  const first = await createType(api);
  const other = await createType(api);
  expect((await book(api, first)).status).toBe(201);
  async function insert(startAt: string, endAt: string) {
    try {
      await api.db.query(
        `INSERT INTO bookings(event_type_id, start_at, end_at, guest_name, management_key_hash, created_at, updated_at)
          VALUES ($1, $2, $3, 'Тест', $4, $5, $5)`,
        [other, startAt, endAt, randomBytes(32), api.now],
      );
      return 'inserted';
    } catch (error) {
      return (error as { code: string }).code;
    }
  }
  expect(await insert(overlappingSlot.startAt, overlappingSlot.endAt)).toBe(
    '23P01',
  );
  expect(await insert(initialSlot.endAt, initialSlot.endAt)).toBe('23514');
  expect(await insert(initialSlot.endAt, '2026-01-12T09:00:00Z')).toBe(
    'inserted',
  );
});
