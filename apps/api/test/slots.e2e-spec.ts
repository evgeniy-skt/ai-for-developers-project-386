import { randomUUID } from 'node:crypto';
import { startApi } from './support/api.js';

type Api = Awaited<ReturnType<typeof startApi>>;

async function createType(api: Api) {
  const { body } = await api.http
    .post('/api/v1/owner/event-types')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      name: 'Знакомство',
      description: 'Поговорим о целях',
      durationMinutes: 45,
    })
    .expect(201);
  return body.data.id as string;
}

function schedule(
  api: Api,
  hours: Record<number, { start: string; end: string }[]>,
  timeZone = 'Europe/Moscow',
) {
  return api.http
    .patch('/api/v1/owner/schedule')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      version: 1,
      timeZone,
      minNoticeMinutes: 60,
      week: [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
        dayOfWeek,
        intervals: hours[dayOfWeek] ?? [],
      })),
      upsertExceptions: [],
      deleteDates: [],
    })
    .expect(200);
}

function slots(api: Api, eventTypeId: string) {
  return api.http.get('/api/v1/slots').query({ eventTypeId }).expect(200);
}

it('requires a valid active type before exposing the grid', async () => {
  const api = await startApi();
  const path = '/api/v1/slots';
  for (const query of [{}, { eventTypeId: 'invalid' }]) {
    await api.http
      .get(path)
      .query(query)
      .expect(422)
      .expect({
        serverNow: api.now,
        error: {
          code: 'VALIDATION_ERROR',
          fields: { eventTypeId: 'INVALID_VALUE' },
        },
      });
  }
  await api.http
    .get(path)
    .query({ eventTypeId: randomUUID() })
    .expect(404)
    .expect({
      serverNow: api.now,
      error: { code: 'NOT_FOUND' },
    });
  const eventTypeId = await createType(api);
  await api.db.query('UPDATE event_types SET archived_at = $1 WHERE id = $2', [
    api.now,
    eventTypeId,
  ]);
  await api.http
    .get(path)
    .query({ eventTypeId })
    .expect(409)
    .expect({
      serverNow: api.now,
      error: { code: 'EVENT_TYPE_ARCHIVED' },
    });
});

it('keeps a start with 60 minutes of notice and drops it one second later', async () => {
  const api = await startApi('2026-01-12T05:00:00.000Z');
  const id = await createType(api);
  expect((await slots(api, id)).body.data.slots[0].startAt).toBe(
    '2026-01-12T06:00:00.000Z',
  );
  api.setTime('2026-01-12T05:00:01.000Z');
  expect((await slots(api, id)).body.data.slots[0].startAt).toBe(
    '2026-01-12T06:30:00.000Z',
  );
});

it('uses the same server time for the grid and the response when a read spans midnight', async () => {
  const api = await startApi('2026-01-12T20:59:59.000Z');
  const id = await createType(api);
  const before = api.now;
  const blocker = await api.db.connect();
  await blocker.query('BEGIN');
  await blocker.query('LOCK TABLE weekly_intervals IN ACCESS EXCLUSIVE MODE');
  const pending = slots(api, id).then((response) => response);
  try {
    await expect
      .poll(
        async () => {
          const { rows } = await blocker.query(
            `SELECT count(*)::int AS waiting FROM pg_locks
           WHERE NOT granted AND pg_backend_pid() = ANY(pg_blocking_pids(pid))`,
          );
          return rows[0].waiting;
        },
        { timeout: 2000 },
      )
      .toBe(1);
    api.setTime('2026-01-12T21:00:00.000Z');
  } finally {
    await blocker.query('ROLLBACK');
    blocker.release();
  }
  const { body } = await pending;
  expect([
    [before, '2026-01-12'],
    [api.now, '2026-01-13'],
  ]).toContainEqual([body.serverNow, body.data.windowStartDate]);
});

it('offers the current owner date and 13 more, in UTC order, shifting only on a new read', async () => {
  const api = await startApi('2026-01-11T21:00:00.000Z');
  const id = await createType(api);
  await schedule(api, {
    1: [{ start: '01:00', end: '01:45' }],
    7: [{ start: '23:15', end: '24:00' }],
  });
  await slots(api, id).expect({
    serverNow: api.now,
    data: {
      eventType: {
        id,
        version: 1,
        name: 'Знакомство',
        description: 'Поговорим о целях',
        durationMinutes: 45,
      },
      ownerTimeZone: 'Europe/Moscow',
      windowStartDate: '2026-01-12',
      windowEndDate: '2026-01-25',
      minNoticeMinutes: 60,
      slots: [
        {
          startAt: '2026-01-11T22:00:00.000Z',
          endAt: '2026-01-11T22:45:00.000Z',
        },
        {
          startAt: '2026-01-18T20:15:00.000Z',
          endAt: '2026-01-18T21:00:00.000Z',
        },
        {
          startAt: '2026-01-18T22:00:00.000Z',
          endAt: '2026-01-18T22:45:00.000Z',
        },
        {
          startAt: '2026-01-25T20:15:00.000Z',
          endAt: '2026-01-25T21:00:00.000Z',
        },
      ],
    },
  });

  api.setTime('2026-01-12T21:00:00.000Z');
  const { body } = await slots(api, id);
  expect(body.data).toMatchObject({
    windowStartDate: '2026-01-13',
    windowEndDate: '2026-01-26',
  });
  expect(body.data.slots.at(-1).startAt).toBe('2026-01-25T22:00:00.000Z');
});

it('steps from each opening and fits 45 minutes before a break or closing time', async () => {
  const api = await startApi('2026-01-12T00:00:00.000Z');
  const id = await createType(api);
  await schedule(
    api,
    {
      1: [{ start: '09:00', end: '18:00' }],
      2: [{ start: '09:15', end: '18:00' }],
      3: [
        { start: '09:10', end: '10:24' },
        { start: '11:02', end: '12:17' },
        { start: '23:30', end: '24:00' },
      ],
    },
    'UTC',
  );
  const { body } = await slots(api, id);
  const times = body.data.slots as { startAt: string; endAt: string }[];
  const on = (date: string) =>
    times.filter(({ startAt }) => startAt.startsWith(date));
  expect(on('2026-01-12').at(-1)).toEqual({
    startAt: '2026-01-12T17:00:00.000Z',
    endAt: '2026-01-12T17:45:00.000Z',
  });
  expect(on('2026-01-13').at(-1)).toEqual({
    startAt: '2026-01-13T17:15:00.000Z',
    endAt: '2026-01-13T18:00:00.000Z',
  });
  expect(on('2026-01-14').map(({ startAt }) => startAt)).toEqual([
    '2026-01-14T09:10:00.000Z',
    '2026-01-14T11:02:00.000Z',
    '2026-01-14T11:32:00.000Z',
  ]);
});

it.each([
  {
    day: '2026-03-29',
    interval: { start: '01:15', end: '02:00' },
    expected: [['00:15', '01:00']],
  },
  {
    day: '2026-03-29',
    interval: { start: '01:00', end: '03:30' },
    expected: [
      ['00:00', '00:45'],
      ['00:30', '01:15'],
    ],
  },
  {
    day: '2026-10-25',
    interval: { start: '02:00', end: '03:00' },
    expected: [
      ['00:00', '00:45'],
      ['00:30', '01:15'],
    ],
  },
])(
  'uses the first real start and 45 elapsed minutes on $day from $interval.start',
  async ({ day, interval, expected }) => {
    const api = await startApi(
      new Date(Date.parse(`${day}T00:00:00.000Z`) - 60 * 60_000).toISOString(),
    );
    const id = await createType(api);
    await schedule(api, { 7: [interval] }, 'Europe/Berlin');
    const { body } = await slots(api, id);
    expect(
      body.data.slots.filter(({ startAt }: { startAt: string }) =>
        startAt.startsWith(day),
      ),
    ).toEqual(
      expected.map(([start, end]) => ({
        startAt: `${day}T${start}:00.000Z`,
        endAt: `${day}T${end}:00.000Z`,
      })),
    );
  },
);
