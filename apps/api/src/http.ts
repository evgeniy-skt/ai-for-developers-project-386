import {
  type ArgumentsHost,
  BadRequestException,
  Catch,
  type ExceptionFilter,
  NotFoundException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import type { Response } from 'express';
import type { Clock } from './database.js';

// Time-dependent reads must report the same instant used to compute their data.
export class ApiSnapshot<T> {
  constructor(
    readonly serverNow: Date,
    readonly data: T,
  ) {}
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: {
      fields?: Record<string, string>;
      current?: unknown;
    } = {},
  ) {
    super(code);
  }
}

export const validation = new StandardSchemaValidationPipe({
  exceptionFactory(issues) {
    const fields: Record<string, string> = {};
    for (const issue of issues) {
      const path = issue.path
        ?.map((part) => (typeof part === 'object' ? part.key : part))
        .join('.');
      fields[path || 'body'] = 'INVALID_VALUE';
    }
    return new ApiError(422, 'VALIDATION_ERROR', { fields });
  },
});

function publicError(error: unknown) {
  if (error instanceof ApiError) return error;
  if (error instanceof NotFoundException) return new ApiError(404, 'NOT_FOUND');
  if (error instanceof BadRequestException)
    return new ApiError(400, 'BAD_REQUEST');
  return new ApiError(500, 'INTERNAL_ERROR');
}

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  constructor(private readonly clock: Clock) {}

  catch(error: unknown, host: ArgumentsHost) {
    const { status, code, details } = publicError(error);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({
        serverNow: this.clock.now(),
        error: { code, ...details },
      });
  }
}
