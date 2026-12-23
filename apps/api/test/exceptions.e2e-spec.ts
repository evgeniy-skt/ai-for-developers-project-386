import { randomUUID } from 'node:crypto';
import { startApi } from './support/api.js';

type Api = Awaited<ReturnType<typeof startApi>>;
const path = '/api/v1/owner/schedule';
const week = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
  dayOfWeek,
  intervals: [{ start: '09:00', end: '10:00' }],
}));
const settings = { timeZone: 'Europe/Moscow', minNoticeMinutes: 60, week };
const closed = { date: '2028-02-29', intervals: [] };
const special = {
  date: '2028-03-01',
  intervals: [
    { start: '00:10', end: '01:10' },
    { start: '23:17', end: '24:00' },
  ],
};

function save(api: Api, changes: Record<string, unknown>) {
  return api.http
    .patch(path)
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      version: 1,
      ...settings,
      upsertExceptions: [],
      deleteDates: [],
      ...changes,
    });
}

function read(api: Api, month: string) {
  return api.http.get(path).query({ month }).expect(200);
}

it('saves several months together and filters only exceptions by local month', async () => {
  const api = await startApi();
  const upsertExceptions = [closed, special];
  await save(api, { upsertExceptions })
    .expect(200)
    .expect({
      serverNow: api.now,
      data: { ...settings, version: 2, upsertExceptions, deleteDates: [] },
    });
  for (const [month, exceptions] of [
    ['2028-02', [closed]],
    ['2028-03', [special]],
    ['2028-04', []],
  ] as const) {
    await read(api, month).expect({
      serverNow: api.now,
      data: { ...settings, version: 2, exceptions },
    });
  }
});

it('updates and deletes only named dates and increments the shared version only on change', async () => {
  const api = await startApi();
  const untouched = { date: '2028-03-02', intervals: [] };
  await save(api, { upsertExceptions: [special, closed, untouched] }).expect(
    200,
  );
  const patch = {
    timeZone: 'Asia/Kathmandu',
    minNoticeMinutes: 10,
    week: week.map(({ dayOfWeek }) => ({ dayOfWeek, intervals: [] })),
    upsertExceptions: [{ ...special, intervals: [] }],
    deleteDates: [closed.date],
  };
  for (const version of [2, 3]) {
    await save(api, { ...patch, version })
      .expect(200)
      .expect({ serverNow: api.now, data: { ...patch, version: 3 } });
  }
  const current = {
    timeZone: patch.timeZone,
    minNoticeMinutes: 10,
    week: patch.week,
    version: 3,
  };
  await read(api, '2028-02').expect({
    serverNow: api.now,
    data: { ...current, exceptions: [] },
  });
  await read(api, '2028-03').expect({
    serverNow: api.now,
    data: { ...current, exceptions: [...patch.upsertExceptions, untouched] },
  });
  await save(api, {
    ...patch,
    version: 3,
    deleteDates: [special.date],
    upsertExceptions: [],
  })
    .expect(200)
    .expect(({ body }) => expect(body.data.version).toBe(4));
});

it('returns current settings and only affected dates on a stale save across months', async () => {
  const api = await startApi();
  await save(api, {
    upsertExceptions: [closed, special, { date: '2028-03-02', intervals: [] }],
  }).expect(200);
  await save(api, {
    timeZone: 'UTC',
    upsertExceptions: [
      { ...closed, intervals: special.intervals },
      { date: '2028-05-01', intervals: [] },
    ],
    deleteDates: [special.date],
  })
    .expect(409)
    .expect({
      serverNow: api.now,
      error: {
        code: 'VERSION_CONFLICT',
        current: { ...settings, version: 2, exceptions: [closed, special] },
      },
    });
});

it('rejects invalid dates, duplicates and overlap without changing settings, week or dates', async () => {
  const api = await startApi();
  await save(api, { upsertExceptions: [closed] }).expect(200);
  const overlap = {
    ...special,
    intervals: [{ start: '00:20', end: '00:30' }, ...special.intervals],
  };
  for (const [invalid, field] of [
    [
      { upsertExceptions: [{ ...closed, date: '2027-02-29' }] },
      'upsertExceptions.0.date',
    ],
    [{ deleteDates: ['0000-01-01'] }, 'deleteDates.0'],
    [{ deleteDates: ['2028-04-31'] }, 'deleteDates.0'],
    [{ upsertExceptions: [overlap] }, 'upsertExceptions.0.intervals'],
    [{ upsertExceptions: [special, special] }, 'upsertExceptions.1.date'],
    [{ deleteDates: [closed.date, closed.date] }, 'deleteDates.1'],
    [{ deleteDates: [special.date] }, 'deleteDates.0'],
  ] as const) {
    const { body } = await save(api, {
      version: 2,
      minNoticeMinutes: 0,
      week: week.map(({ dayOfWeek }) => ({ dayOfWeek, intervals: [] })),
      upsertExceptions: [special],
      deleteDates: [closed.date],
      ...invalid,
    }).expect(422);
    expect(body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      fields: { [field]: 'INVALID_VALUE' },
    });
  }
  await read(api, '2028-02').expect({
    serverNow: api.now,
    data: { ...settings, version: 2, exceptions: [closed] },
  });
  expect((await read(api, '2028-03')).body.data.exceptions).toEqual([]);
});

it('enforces one exception per date and disjoint local intervals in PostgreSQL', async () => {
  const { db } = await startApi();
  const add = (date: string) =>
    db.query('INSERT INTO schedule_exceptions (local_date) VALUES ($1)', [
      date,
    ]);
  const hours = (date: string, start: number, end: number) =>
    db.query(
      'INSERT INTO exception_intervals (local_date, start_minute, end_minute) VALUES ($1, $2, $3)',
      [date, start, end],
    );
  await add(closed.date);
  await add(special.date);
  await expect(add(special.date)).rejects.toMatchObject({ code: '23505' });
  await hours(closed.date, 0, 1440);
  await hours(special.date, 0, 30);
  await hours(special.date, 30, 1440);
  await expect(hours(special.date, 29, 31)).rejects.toMatchObject({
    code: '23P01',
  });
  await expect(hours(special.date, 1440, 1441)).rejects.toMatchObject({
    code: '23514',
  });
});

it('rolls back the entire patch when PostgreSQL rejects the new hours', async () => {
  const api = await startApi();
  await save(api, { upsertExceptions: [closed] }).expect(200);
  await api.db.query(
    'ALTER TABLE exception_intervals ADD CHECK (end_minute < 1440)',
  );
  await save(api, {
    version: 2,
    minNoticeMinutes: 0,
    week: week.map(({ dayOfWeek }) => ({ dayOfWeek, intervals: [] })),
    upsertExceptions: [special],
    deleteDates: [closed.date],
  }).expect(500);
  await read(api, '2028-02').expect({
    serverNow: api.now,
    data: { ...settings, version: 2, exceptions: [closed] },
  });
  expect((await read(api, '2028-03')).body.data.exceptions).toEqual([]);
});

it('uses owner dates across midnight and restarts the slot grid at each replacement interval', async () => {
  const api = await startApi('2028-02-28T21:00:00.000Z');
  const type = await api.http
    .post('/api/v1/owner/event-types')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      name: 'Знакомство',
      durationMinutes: 30,
    })
    .expect(201);
  const starts = async () => {
    const { body } = await api.http
      .get('/api/v1/slots')
      .query({ eventTypeId: type.body.data.id })
      .expect(200);
    return body.data.slots
      .slice(0, 4)
      .map((slot: { startAt: string }) => slot.startAt);
  };
  await save(api, { upsertExceptions: [closed, special] }).expect(200);
  expect(await starts()).toEqual([
    '2028-02-29T21:10:00.000Z',
    '2028-02-29T21:40:00.000Z',
    '2028-03-01T20:17:00.000Z',
    '2028-03-02T06:00:00.000Z',
  ]);
  await save(api, {
    version: 2,
    deleteDates: [closed.date, special.date],
  }).expect(200);
  expect(await starts()).toEqual([
    '2028-02-29T06:00:00.000Z',
    '2028-02-29T06:30:00.000Z',
    '2028-03-01T06:00:00.000Z',
    '2028-03-01T06:30:00.000Z',
  ]);
});
