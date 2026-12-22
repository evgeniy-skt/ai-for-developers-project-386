import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import request from 'supertest';
import { inject, onTestFinished } from 'vitest';
import { createApplication } from '../../src/application.js';
import { Database } from '../../src/database.js';
import { migrate } from '../../src/migrate.js';
import { SETTINGS, type Settings } from '../../src/settings.js';

export async function startApi(initialTime = '2026-01-12T06:00:00.000Z') {
  const name = `test_${randomUUID().replaceAll('-', '')}`;
  const admin = new Client({ connectionString: inject('postgresUrl') });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${name}`);
  } finally {
    await admin.end();
  }

  const connectionString = new URL(name, inject('postgresUrl')).href;
  let time = new Date(initialTime);
  let webOrigin = 'http://127.0.0.1:5173';
  async function listen(port = 0) {
    await migrate(connectionString);
    const server = await createApplication(
      {
        PORT: '3100',
        WEB_ORIGIN: webOrigin,
        DATABASE_URL: connectionString,
        OWNER_EMAIL: 'owner@example.com',
        MAIL_MODE: 'simulator',
      },
      { now: () => new Date(time) },
    );
    await server.listen(port, '127.0.0.1');
    return server;
  }

  let app = await listen();
  onTestFinished(() => app.close());
  return {
    get now() {
      return time.toISOString();
    },
    setTime(value: string) {
      time = new Date(value);
    },
    setWebOrigin(value: string) {
      webOrigin = value;
      app.get<Settings>(SETTINGS).WEB_ORIGIN = value;
    },
    get db() {
      return app.get(Database).pool;
    },
    get url() {
      return app.getUrl();
    },
    get http() {
      return request(app.getHttpServer());
    },
    async restart() {
      const { port } = new URL(await app.getUrl());
      await app.close();
      app = await listen(Number(port));
    },
  };
}
