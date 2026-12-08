import {createHash, randomBytes, scryptSync, timingSafeEqual} from 'node:crypto';

export const SESSION_COOKIE = 'barbapp_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export function normalizeEmail(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, expected] = stored.split(':');
  if (algorithm !== 'scrypt' || !salt || !expected) return false;
  try {
    const actual = scryptSync(password, salt, 64);
    const wanted = Buffer.from(expected, 'hex');
    return wanted.length === actual.length && timingSafeEqual(actual, wanted);
  } catch {
    return false;
  }
}

export function newSessionToken() {
  return randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
