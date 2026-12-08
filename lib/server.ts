import {empty, normalize} from './model';
import {checkRateLimit, cleanupExpired, getState as readState, mutate as updateState} from './postgres';

export const json = (data: unknown, status = 200) => Response.json(data, {
  status,
  headers: {'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff'},
});

export async function getState(owner: string) {
  const state = await readState(owner);
  return normalize(state || empty());
}

export const mutate = updateState;

export async function hashToken(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

export async function limit(req: Request, slug: string, kind: string, max: number) {
  const now = Math.floor(Date.now() / 1000);
  const window = Math.floor(now / 3600);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
  const key = await hashToken(`${slug}:${ip}:${kind}:${window}`);
  const allowed = await checkRateLimit(key, (window + 1) * 3600, max);
  await cleanupExpired(now);
  return allowed;
}
