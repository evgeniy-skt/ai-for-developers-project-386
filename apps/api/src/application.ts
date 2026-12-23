import { RequestMethod } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { RequestHandler } from 'express';
import { map } from 'rxjs';
import { AppModule } from './app.module.js';
import { AppController } from './app.controller.js';
import { Clock, Database } from './database.js';
import { ApiErrorFilter, ApiSnapshot, validation } from './http.js';
import { readSettings } from './settings.js';

export async function createApplication(
  env: NodeJS.ProcessEnv,
  clock = new Clock(),
) {
  const settings = readSettings(env);
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.register(settings, clock),
    { abortOnError: false, logger: false },
  );
  try {
    const result = await app
      .get(Database)
      .pool.query('SELECT id FROM calendar_settings WHERE id = 1');
    if (result.rowCount !== 1) throw new Error();
  } catch {
    await app.close();
    throw new Error('DATABASE_NOT_READY');
  }
  const noStore: RequestHandler = (_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  };
  app.use('/api/v1', noStore);
  // A full week can contain 10,080 separate one-minute intervals.
  app.useBodyParser('json', { limit: '512kb' });
  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });
  app.useGlobalPipes(validation);
  app.useGlobalFilters(new ApiErrorFilter(clock));
  app.useGlobalInterceptors({
    intercept(context, next) {
      if (context.getClass() === AppController) return next.handle();
      return next
        .handle()
        .pipe(
          map((data) =>
            data instanceof ApiSnapshot
              ? data
              : { serverNow: clock.now(), data },
          ),
        );
    },
  });
  return app;
}
