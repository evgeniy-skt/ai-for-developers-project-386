import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';
import { Client } from 'pg';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    postgresUrl: string;
  }
}

const exec = promisify(execFile);

export default async function setup(project: TestProject) {
  const password = randomBytes(32).toString('hex');
  const { stdout } = await exec(
    'docker',
    [
      'run',
      '--detach',
      '--rm',
      '--publish',
      '127.0.0.1::5432',
      '--env',
      'POSTGRES_PASSWORD',
      'postgres:17-alpine',
      '-c',
      'log_min_error_statement=panic',
      '-c',
      'log_error_verbosity=terse',
    ],
    { env: { ...process.env, POSTGRES_PASSWORD: password } },
  );
  const id = stdout.trim();
  const stop = async () => {
    await exec('docker', ['stop', '--timeout', '2', id]);
  };
  try {
    const port = await exec('docker', ['port', id, '5432/tcp']);
    const address = port.stdout.trim();
    if (!/^127\.0\.0\.1:\d+$/.test(address))
      throw new Error('Expected a local PostgreSQL port');
    const connectionString = `postgresql://postgres:${password}@${address}/postgres?sslmode=disable`;
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      const client = new Client({
        connectionString,
        connectionTimeoutMillis: 1000,
      });
      try {
        await client.connect();
        await client.query('SELECT 1');
        project.provide('postgresUrl', connectionString);
        return stop;
      } catch {
        await setTimeout(100);
      } finally {
        await client.end();
      }
    }
    throw new Error('Test PostgreSQL did not start in 30 seconds');
  } catch (error) {
    await stop();
    throw error;
  }
}
