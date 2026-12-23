import { createHash, randomBytes } from 'node:crypto';
import { ApiError } from '../http.js';

function digest(key: string) {
  return createHash('sha256').update(key).digest();
}

export function managementLink(origin: string) {
  const key = randomBytes(32).toString('base64url');
  return {
    managementUrl: `${origin}/booking/manage#${key}`,
    hash: digest(key),
  };
}

export function guestAccess(authorization?: string) {
  const match = /^Bearer ([\w-]{43})$/i.exec(authorization ?? '');
  if (!match) throw new ApiError(404, 'NOT_FOUND');
  return { hash: digest(match[1]) };
}
