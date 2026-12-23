import { z } from 'zod';
import { ApiError } from './http.js';

export const operationFields = {
  operationId: z.uuid(),
  firstSentAt: z.iso.datetime(),
};

export function checkOperation(
  firstSentAt: string,
  key: string | undefined,
  now: Date,
) {
  if (!key?.trim()) {
    throw new ApiError(422, 'VALIDATION_ERROR', {
      fields: { 'X-Operation-Key': 'REQUIRED' },
    });
  }
  const age = now.getTime() - Date.parse(firstSentAt);
  if (age < -60_000) {
    throw new ApiError(422, 'VALIDATION_ERROR', {
      fields: { firstSentAt: 'FUTURE_TIME' },
    });
  }
  if (age >= 2 * 60 * 60_000) throw new ApiError(410, 'ATTEMPT_EXPIRED');
}
