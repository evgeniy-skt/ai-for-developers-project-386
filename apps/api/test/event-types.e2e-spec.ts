import { randomUUID } from 'node:crypto';
import { startApi } from './support/api.js';

function create(
  api: Awaited<ReturnType<typeof startApi>>,
  values: Record<string, unknown>,
) {
  return api.http
    .post('/api/v1/owner/event-types')
    .set('X-Operation-Key', randomUUID())
    .send({
      operationId: randomUUID(),
      firstSentAt: api.now,
      name: 'Знакомство',
      durationMinutes: 45,
      ...values,
    });
}

describe('Event types', () => {
  it('creates an active event type and serves its public fields after a restart', async () => {
    const api = await startApi();
    const created = await create(api, {
      name: '  Консультация  ',
      description: 'Вопросы\nи ответы',
      durationMinutes: 45,
    }).expect(201);
    const item = {
      id: expect.stringMatching(
        /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/,
      ),
      version: 1,
      name: 'Консультация',
      description: 'Вопросы\nи ответы',
      durationMinutes: 45,
    };
    expect(created.body).toEqual({
      serverNow: api.now,
      data: {
        ...item,
        archivedAt: null,
        createdAt: api.now,
        updatedAt: api.now,
      },
    });

    await api.restart();
    const owner = await api.http
      .get('/api/v1/owner/event-types?state=active')
      .expect(200);
    expect(owner.body).toEqual({
      serverNow: api.now,
      data: { items: [created.body.data] },
    });
    const guest = await api.http.get('/api/v1/event-types').expect(200);
    expect(guest.body).toEqual({
      serverNow: api.now,
      data: { items: [{ ...item, id: created.body.data.id }] },
    });
  });

  it('accepts inclusive bounds and duplicate names, and returns all invalid fields without saving', async () => {
    const api = await startApi();
    const name = '⭐'.repeat(100);
    const description = 'я'.repeat(2000);
    await create(api, {
      name: ` ${name} `,
      description,
      durationMinutes: 480,
    }).expect(201);
    await create(api, { name, durationMinutes: 5 }).expect(201);
    const shortest = await create(api, { name: 'Я', description: '' }).expect(
      201,
    );
    expect(shortest.body.data.description).toBe('');

    for (const invalid of [
      { name: '', durationMinutes: 4, description: `${description}я` },
      { name: ` ${name}а`, durationMinutes: 481 },
      { name: '  ', durationMinutes: 5.5 },
      { name: 'Две\nстроки', durationMinutes: '5' },
      { name: undefined, durationMinutes: undefined },
      { name: 'Перенос\r', description: null },
      { description: '\0' },
    ]) {
      const { body } = await create(api, invalid).expect(422);
      expect(body).toEqual({
        serverNow: api.now,
        error: {
          code: 'VALIDATION_ERROR',
          fields: Object.fromEntries(
            Object.keys(invalid).map((field) => [field, expect.any(String)]),
          ),
        },
      });
    }
    const { body } = await api.http.get('/api/v1/event-types').expect(200);
    expect(body.data.items).toHaveLength(3);
    expect(body.data.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name, durationMinutes: 480, description }),
        expect.objectContaining({ name, durationMinutes: 5, description: '' }),
      ]),
    );
  });

  it('requires operation metadata and checks the age after waiting for the calendar lock', async () => {
    const api = await startApi();
    await create(api, { operationId: 'invalid' }).expect(422);
    await create(api, { firstSentAt: '2026-01-12 06:00:00' }).expect(422);
    await api.http
      .post('/api/v1/owner/event-types')
      .send({
        name: 'Знакомство',
        durationMinutes: 45,
        operationId: randomUUID(),
        firstSentAt: api.now,
      })
      .expect(422);
    const future = await create(api, {
      firstSentAt: '2026-01-12T06:01:00.001Z',
    }).expect(422);
    expect(future.body.error.fields).toEqual({ firstSentAt: 'FUTURE_TIME' });
    const blocker = await api.db.connect();
    await blocker.query('BEGIN');
    await blocker.query('SELECT id FROM calendar_settings FOR UPDATE');
    const pending = create(api, {}).then((result) => result);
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
      api.setTime('2026-01-12T08:00:00.000Z');
    } finally {
      await blocker.query('ROLLBACK');
      blocker.release();
    }
    const expired = await pending;
    expect(expired.status).toBe(410);
    expect(expired.body).toEqual({
      serverNow: api.now,
      error: { code: 'ATTEMPT_EXPIRED' },
    });
    await api.http
      .get('/api/v1/event-types')
      .expect({ serverNow: api.now, data: { items: [] } });
    await create(api, { firstSentAt: '2026-01-12T08:01:00.000Z' }).expect(201);
  });

  it('only shows archived types to the owner and returns details by UUID', async () => {
    const api = await startApi();
    const { body } = await create(api, {}).expect(201);
    const path = `/api/v1/owner/event-types/${body.data.id}`;
    await api.http
      .get(path)
      .expect(200)
      .expect({
        serverNow: api.now,
        data: { ...body.data, futureConfirmedCount: 0 },
      });
    await api.db.query('UPDATE event_types SET archived_at = $1', [api.now]);
    for (const list of ['/event-types', '/owner/event-types?state=active']) {
      await api.http
        .get(`/api/v1${list}`)
        .expect({ serverNow: api.now, data: { items: [] } });
    }
    await api.http.get('/api/v1/owner/event-types?state=archived').expect({
      serverNow: api.now,
      data: { items: [{ ...body.data, archivedAt: api.now }] },
    });
    await api.http.get('/api/v1/owner/event-types?state=all').expect(422);
    await api.http
      .get(`/api/v1/owner/event-types/${randomUUID()}`)
      .expect(404)
      .expect({
        serverNow: api.now,
        error: { code: 'NOT_FOUND' },
      });
  });

  it('rolls back a failed commit and keeps submitted data out of errors, caches and logs', async () => {
    const api = await startApi();
    const key = randomUUID();
    const name = 'guest@example.com';
    const path = '/api/v1/owner/event-types';
    await api.db.query(`
      CREATE FUNCTION reject_insert() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'Rejected: %', NEW.name; END $$;
      CREATE CONSTRAINT TRIGGER reject_insert AFTER INSERT ON event_types
        DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION reject_insert();
    `);
    const out = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const err = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    try {
      const failure = await api.http
        .post(path)
        .set('X-Operation-Key', key)
        .send({
          operationId: randomUUID(),
          firstSentAt: api.now,
          name,
          durationMinutes: 45,
        })
        .expect(500);
      const malformed = await api.http
        .post(path)
        .type('json')
        .send(`{"name":"${name}"`)
        .expect(400);
      const invalid = await create(api, { name, durationMinutes: 0 }).expect(
        422,
      );
      const output = [
        failure.text,
        malformed.text,
        invalid.text,
        out.mock.calls,
        err.mock.calls,
      ].join();
      expect(output.includes(key) || output.includes(name)).toBe(false);
      expect(failure.body).toEqual({
        serverNow: api.now,
        error: { code: 'INTERNAL_ERROR' },
      });
      expect(malformed.body).toEqual({
        serverNow: api.now,
        error: { code: 'BAD_REQUEST' },
      });
      expect(failure.headers['cache-control']).toBe('no-store');
    } finally {
      out.mockRestore();
      err.mockRestore();
    }
    await api.http
      .get(path)
      .expect({ serverNow: api.now, data: { items: [] } });
    await api.db.query('DROP TRIGGER reject_insert ON event_types');
    await create(api, {}).expect(201).expect('Cache-Control', 'no-store');
  });
});
