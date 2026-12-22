import { readdir, readFile } from 'node:fs/promises';
import { Client } from 'pg';

export async function migrate(connectionString: string) {
  const directory = new URL('../migrations/', import.meta.url);
  const files = (await readdir(directory))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(4817)');
    await client.query(
      'CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)',
    );
    const applied = await client.query<{ name: string }>(
      'SELECT name FROM migrations',
    );
    for (const file of files) {
      if (applied.rows.some(({ name }) => name === file)) continue;
      await client.query(await readFile(new URL(file, directory), 'utf8'));
      await client.query('INSERT INTO migrations (name) VALUES ($1)', [file]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

if (import.meta.main) {
  try {
    if (!process.env.DATABASE_URL) throw new Error();
    await migrate(process.env.DATABASE_URL);
  } catch {
    console.error('MIGRATION_FAILED');
    process.exitCode = 1;
  }
}
