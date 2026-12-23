import type { OnModuleDestroy } from '@nestjs/common';
import { Pool, type PoolClient } from 'pg';

export class Clock {
  now() {
    return new Date();
  }
}

export class Database implements OnModuleDestroy {
  readonly pool: Pool;

  constructor(
    connectionString: string,
    private readonly clock: Clock,
  ) {
    this.pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
    this.pool.on('error', () => console.error('DATABASE_CONNECTION_FAILED'));
  }

  async write<T>(change: (client: PoolClient, now: Date) => Promise<T>) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const lock = await client.query(
        'SELECT id FROM calendar_settings WHERE id = 1 FOR UPDATE',
      );
      if (lock.rowCount !== 1) throw new Error('CALENDAR_MISSING');
      const result = await change(client, this.clock.now());
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  onModuleDestroy() {
    return this.pool.end();
  }
}
