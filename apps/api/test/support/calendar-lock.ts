import type { Pool } from 'pg';

export async function holdCalendar(db: Pool) {
  const blocker = await db.connect();
  await blocker.query('BEGIN');
  await blocker.query(
    'SELECT id FROM calendar_settings WHERE id = 1 FOR UPDATE',
  );
  return {
    async waitForWriters(count: number) {
      await expect
        .poll(
          async () => {
            const { rowCount } = await db.query(
              `SELECT pid FROM pg_stat_activity
           WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0`,
            );
            return rowCount;
          },
          { timeout: 3000 },
        )
        .toBe(count);
    },
    async release() {
      try {
        await blocker.query('ROLLBACK');
      } finally {
        blocker.release();
      }
    },
  };
}
