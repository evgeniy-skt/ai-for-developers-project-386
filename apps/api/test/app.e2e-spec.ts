import { inject } from 'vitest';
import { createApplication } from '../src/application.js';
import { startApi } from './support/api.js';

describe('Application (e2e)', () => {
  it('/health (GET)', async () => {
    const api = await startApi();
    expect(await api.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    await api.http.get('/health').expect(200).expect({ status: 'ok' });
    await api.http.get('/api/v1/health').expect(404);
  });

  it('refuses missing settings, malformed settings and an unprepared database at startup', async () => {
    const settings = {
      PORT: '3100',
      WEB_ORIGIN: 'http://127.0.0.1:5173',
      DATABASE_URL: inject('postgresUrl'),
      OWNER_EMAIL: 'owner@example.com',
      MAIL_MODE: 'simulator',
    };
    for (const [field, value] of [
      ['PORT', ''],
      ['PORT', '65536'],
      ['PORT', '3.5'],
      ['WEB_ORIGIN', ''],
      ['WEB_ORIGIN', 'http://localhost/path'],
      ['WEB_ORIGIN', 'file:///path'],
      ['DATABASE_URL', ''],
      ['DATABASE_URL', 'http://localhost'],
      ['OWNER_EMAIL', ''],
      ['OWNER_EMAIL', 'owner'],
      ['MAIL_MODE', 'unknown'],
    ]) {
      const error = await createApplication({
        ...settings,
        [field]: value,
      }).then(
        (app) => app.close(),
        (failure: Error) => failure.message,
      );
      expect(error === `INVALID_${field}`, field).toBe(true);
    }
    const error = await createApplication(settings).then(
      (app) => app.close(),
      (failure: Error) => failure.message,
    );
    expect(error === 'DATABASE_NOT_READY').toBe(true);
  });
});
