import { existsSync } from 'node:fs';
import { createApplication } from './application.js';
import { SETTINGS, type Settings } from './settings.js';

try {
  const file = new URL('../../../.env', import.meta.url);
  if (existsSync(file)) process.loadEnvFile(file);
  const app = await createApplication(process.env);
  app.enableShutdownHooks();
  await app.listen(app.get<Settings>(SETTINGS).PORT, '127.0.0.1');
} catch (error) {
  const code = error instanceof Error ? error.message : '';
  console.error(
    /^(INVALID_[A-Z_]+|DATABASE_NOT_READY)$/.test(code)
      ? code
      : 'STARTUP_FAILED',
  );
  process.exit(1);
}
