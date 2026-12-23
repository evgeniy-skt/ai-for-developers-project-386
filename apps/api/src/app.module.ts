import { type DynamicModule, Global, Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { BookingsController } from './bookings/bookings.controller.js';
import { Clock, Database } from './database.js';
import { EventTypesController } from './event-types/event-types.controller.js';
import { ScheduleController } from './schedule/schedule.controller.js';
import { SETTINGS, type Settings } from './settings.js';
import { SlotsController } from './slots/slots.controller.js';

@Global()
@Module({
  controllers: [
    AppController,
    BookingsController,
    EventTypesController,
    ScheduleController,
    SlotsController,
  ],
})
export class AppModule {
  static register(settings: Settings, clock: Clock): DynamicModule {
    return {
      module: AppModule,
      providers: [
        { provide: SETTINGS, useValue: settings },
        { provide: Clock, useValue: clock },
        {
          provide: Database,
          useFactory: () => new Database(settings.DATABASE_URL, clock),
        },
      ],
      exports: [Clock, Database, SETTINGS],
    };
  }
}
