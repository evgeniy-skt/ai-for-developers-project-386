import { randomUUID } from 'node:crypto';
import { startApi } from './support/api.js';

const path = '/api/v1/owner/schedule';
const january = `${path}?month=2026-01`;
const initial = {
  version: 1,
  timeZone: 'Europe/Moscow',
  minNoticeMinutes: 60,
  week: [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
    dayOfWeek,
    intervals: dayOfWeek <= 5 ? [{ start: '09:00', end: '18:00' }] : [],
  })),
};
const changes = { ...initial, upsertExceptions: [], deleteDates: [] };

function save(
  api: Awaited<ReturnType<typeof startApi>>,
  values: Record<string, unknown>,
) {
  return api.http
    .patch(path)
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      ...changes,
      ...values,
    });
}

describe('Owner schedule', () => {
  it('starts with five working days and two days off in Moscow', async () => {
    const api = await startApi();
    await api.http
      .get(january)
      .expect(200)
      .expect({
        serverNow: api.now,
        data: { ...initial, exceptions: [] },
      });
  });

  it('requires a valid year and month on reads', async () => {
    const api = await startApi();
    for (const suffix of [
      '',
      '?month=2026-1',
      '?month=2026-00',
      '?month=2026-13',
    ]) {
      const { body } = await api.http.get(path + suffix).expect(422);
      expect(body.error).toEqual({
        code: 'VALIDATION_ERROR',
        fields: { month: expect.any(String) },
      });
    }
  });

  it('enforces day and minute bounds and non-overlap even for direct SQL writes', async () => {
    const api = await startApi();
    const insert = (day: number, start: number, end: number) =>
      api.db.query(
        'INSERT INTO weekly_intervals (day_of_week, start_minute, end_minute) VALUES ($1, $2, $3)',
        [day, start, end],
      );
    await insert(6, 0, 550);
    await insert(6, 550, 1440);
    await insert(7, 0, 1440);
    await expect(insert(6, 549, 551)).rejects.toMatchObject({ code: '23P01' });
    for (const [day, start, end] of [
      [0, 0, 1],
      [8, 0, 1],
      [1, -1, 0],
      [1, 0, 0],
      [1, 1440, 1441],
    ]) {
      await expect(insert(day, start, end)).rejects.toMatchObject({
        code: '23514',
      });
    }
  });

  it('saves minute-precise breaks, adjacent intervals and both sides of midnight', async () => {
    const api = await startApi();
    const week = [
      {
        dayOfWeek: 1,
        intervals: [
          { start: '09:01', end: '12:30' },
          { start: '12:30', end: '12:31' },
          { start: '22:00', end: '24:00' },
        ],
      },
      { dayOfWeek: 2, intervals: [{ start: '00:00', end: '02:00' }] },
      ...[3, 4, 5, 6, 7].map((dayOfWeek) => ({ dayOfWeek, intervals: [] })),
    ];
    const updated = { timeZone: 'Asia/Kathmandu', minNoticeMinutes: 0, week };
    await save(api, updated)
      .expect(200)
      .expect({
        serverNow: api.now,
        data: { ...changes, ...updated, version: 2 },
      });
    await api.restart();
    await api.http
      .get(`${path}?month=2026-02`)
      .expect(200)
      .expect({
        serverNow: api.now,
        data: { ...updated, version: 2, exceptions: [] },
      });
    const closed = {
      timeZone: 'UTC',
      minNoticeMinutes: 10080,
      week: week.map(({ dayOfWeek }) => ({ dayOfWeek, intervals: [] })),
    };
    await save(api, { ...closed, version: 2 }).expect(200);
    await api.http
      .get(january)
      .expect(200)
      .expect({
        serverNow: api.now,
        data: { ...closed, version: 3, exceptions: [] },
      });
  });

  it('accepts a full week of adjacent one-minute intervals in one request', async () => {
    const api = await startApi();
    const times = Array.from({ length: 1440 }, (_, i) =>
      new Date(i * 60_000).toISOString().slice(11, 16),
    );
    const intervals = times.map((start, i) => ({
      start,
      end: times[i + 1] ?? '24:00',
    }));
    const week = initial.week.map(({ dayOfWeek }) => ({
      dayOfWeek,
      intervals,
    }));
    await save(api, { week }).expect(200);
    const { body } = await api.http.get(january).expect(200);
    expect(body.data.week).toHaveLength(7);
    for (const day of body.data.week) expect(day.intervals).toHaveLength(1440);
  });

  it('rejects invalid settings and incomplete weeks without changing any field', async () => {
    const api = await startApi();
    const [monday, ...rest] = initial.week;
    for (const [invalid, field] of [
      [{ version: 0 }, 'version'],
      [{ timeZone: 'Europe/Unknown' }, 'timeZone'],
      [{ timeZone: '+03:00' }, 'timeZone'],
      [{ timeZone: 'PST' }, 'timeZone'],
      [{ timeZone: 'SystemV/PST8PDT' }, 'timeZone'],
      [{ minNoticeMinutes: -1 }, 'minNoticeMinutes'],
      [{ minNoticeMinutes: 10081 }, 'minNoticeMinutes'],
      [{ minNoticeMinutes: 0.5 }, 'minNoticeMinutes'],
      [{ minNoticeMinutes: '60' }, 'minNoticeMinutes'],
      [{ week: rest }, 'week'],
      [{ week: [monday, ...initial.week] }, 'week'],
      [{ week: [rest[0], ...rest] }, 'week'],
      [{ week: [{ ...monday, dayOfWeek: 0 }, ...rest] }, 'week.0.dayOfWeek'],
      [{ week: [{ ...monday, dayOfWeek: 8 }, ...rest] }, 'week.0.dayOfWeek'],
      [{ week: [{ dayOfWeek: 1 }, ...rest] }, 'week.0.intervals'],
    ] as const) {
      const { body } = await save(api, {
        timeZone: 'Europe/Berlin',
        minNoticeMinutes: 15,
        ...invalid,
      }).expect(422);
      expect(body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        fields: { [field]: expect.any(String) },
      });
    }
    await api.http.get(january).expect({
      serverNow: api.now,
      data: { ...initial, exceptions: [] },
    });
  });

  it('identifies invalid times, empty intervals and overlaps regardless of order', async () => {
    const api = await startApi();
    for (const [start, end, field] of [
      ['9:00', '10:00', '.0.start'],
      ['00:60', '01:30', '.0.start'],
      ['24:00', '24:00', '.0.start'],
      ['19:10', '24:01', '.0.end'],
      ['19:10', '20:00:00', '.0.end'],
      ['09:00', '09:00', '.0'],
      ['22:00', '02:00', '.0'],
      ['11:59', '12:30', ''],
      ['10:00', '10:01', ''],
      ['09:00', '12:00', ''],
    ]) {
      const intervals = [
        { start, end },
        { start: '09:00', end: '12:00' },
      ];
      const { body } = await save(api, {
        timeZone: 'Europe/Berlin',
        minNoticeMinutes: 45,
        week: [{ dayOfWeek: 1, intervals }, ...initial.week.slice(1)],
      }).expect(422);
      expect(body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        fields: { [`week.0.intervals${field}`]: expect.any(String) },
      });
    }
    await api.http.get(january).expect({
      serverNow: api.now,
      data: { ...initial, exceptions: [] },
    });
  });

  it.each(['settings', 'week'])(
    'keeps the first edit from two tabs (%s first)',
    async (first) => {
      const api = await startApi();
      const settings = { ...initial, timeZone: 'Europe/Berlin' };
      const week = {
        ...initial,
        week: [{ dayOfWeek: 1, intervals: [] }, ...initial.week.slice(1)],
      };
      const [winner, stale] =
        first === 'settings' ? [settings, week] : [week, settings];
      const blocker = await api.db.connect();
      await blocker.query('BEGIN');
      await blocker.query('SELECT id FROM calendar_settings FOR UPDATE');
      async function waitingWriters() {
        const { rows } = await api.db.query(
          `SELECT count(*)::int AS waiting FROM pg_stat_activity
            WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0`,
        );
        return rows[0].waiting;
      }
      const one = save(api, winner).then((result) => result);
      let two;
      try {
        await expect.poll(waitingWriters, { timeout: 2000 }).toBe(1);
        two = save(api, stale).then((result) => result);
        await expect.poll(waitingWriters, { timeout: 2000 }).toBe(2);
      } finally {
        await blocker.query('ROLLBACK');
        blocker.release();
      }
      const [saved, conflict] = await Promise.all([one, two]);
      expect(saved.status).toBe(200);
      expect(saved.body.data.version).toBe(2);
      expect(conflict.status).toBe(409);
      const current = { ...winner, version: 2, exceptions: [] };
      expect(conflict.body).toEqual({
        serverNow: api.now,
        error: { code: 'VERSION_CONFLICT', current },
      });
      await api.http.get(january).expect({ serverNow: api.now, data: current });
      const merged = { ...settings, week: week.week, version: 2 };
      await save(api, merged)
        .expect(200)
        .expect({
          serverNow: api.now,
          data: { ...changes, ...merged, version: 3 },
        });
    },
  );

  it('keeps the version when days or intervals arrive in a different order', async () => {
    const api = await startApi();
    const intervals = [
      { start: '09:00', end: '12:00' },
      { start: '13:00', end: '18:00' },
    ];
    const rest = initial.week.slice(1);
    const week = [{ dayOfWeek: 1, intervals }, ...rest];
    await save(api, { week }).expect(200);
    const reversed = [
      ...rest,
      { dayOfWeek: 1, intervals: intervals.toReversed() },
    ];
    for (const days of [week, reversed]) {
      await save(api, { version: 2, week: days })
        .expect(200)
        .expect({
          serverNow: api.now,
          data: { ...changes, version: 2, week },
        });
    }
    await api.http.get(january).expect({
      serverNow: api.now,
      data: { ...initial, version: 2, week, exceptions: [] },
    });
  });
});
