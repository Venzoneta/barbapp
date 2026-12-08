import {Pool, type QueryResultRow} from 'pg';
import {empty, normalize, type State} from './model';

type StudioRow = {data: unknown; version: number};
type ShopRow = {owner: string};
export type AuthUserRow = {id: string; email: string; password_hash: string; display_name: string};

let pool: Pool | undefined;
let schemaReady: Promise<void> | undefined;

function getPool() {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('Falta DATABASE_URL. Conectá una base Postgres/Neon en Vercel.');
  }
  pool = new Pool({
    connectionString,
    max: Number(process.env.PG_POOL_MAX || 5),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: process.env.NODE_ENV === 'production' ? {rejectUnauthorized: false} : undefined,
  });
  return pool;
}

async function query<T extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []) {
  return getPool().query<T>(text, values);
}

export async function ensureSchema() {
  if (schemaReady) return schemaReady;
  schemaReady = (async () => {
    await query(`
      CREATE TABLE IF NOT EXISTS studios (
        owner TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        version INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS booking_shops (
        slug TEXT PRIMARY KEY,
        owner TEXT NOT NULL UNIQUE
      );
      CREATE TABLE IF NOT EXISTS booking_sessions (
        hash TEXT PRIMARY KEY,
        owner TEXT NOT NULL,
        expires BIGINT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS public_limits (
        key TEXT PRIMARY KEY,
        expires BIGINT NOT NULL,
        count INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS auth_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        display_name TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS auth_sessions (
        token_hash TEXT PRIMARY KEY,
        owner TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
        expires BIGINT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS booking_sessions_expires_idx ON booking_sessions (expires);
      CREATE INDEX IF NOT EXISTS public_limits_expires_idx ON public_limits (expires);
      CREATE INDEX IF NOT EXISTS auth_sessions_expires_idx ON auth_sessions (expires);
    `);
  })().catch(error => {
    schemaReady = undefined;
    throw error;
  });
  return schemaReady;
}

export async function findUserByEmail(email: string): Promise<AuthUserRow | null> {
  await ensureSchema();
  const result = await query<AuthUserRow>('SELECT id, email, password_hash, display_name FROM auth_users WHERE email = $1', [email]);
  return result.rows[0] ?? null;
}

export async function createUser(user: AuthUserRow) {
  await ensureSchema();
  await query('INSERT INTO auth_users(id, email, password_hash, display_name) VALUES($1, $2, $3, $4)', [user.id, user.email, user.password_hash, user.display_name]);
  return user;
}

export async function createAuthSession(tokenHash: string, owner: string, expires: number) {
  await ensureSchema();
  await query('INSERT INTO auth_sessions(token_hash, owner, expires) VALUES($1, $2, $3)', [tokenHash, owner, expires]);
}

export async function findAuthSession(tokenHash: string) {
  await ensureSchema();
  const result = await query<{id: string; email: string; display_name: string; expires: string}>(
    `SELECT u.id, u.email, u.display_name, s.expires
     FROM auth_sessions s JOIN auth_users u ON u.id = s.owner
     WHERE s.token_hash = $1`, [tokenHash],
  );
  const row = result.rows[0];
  if (!row || Number(row.expires) <= Date.now()) {
    if (row) await deleteAuthSession(tokenHash);
    return null;
  }
  return {userId: row.id, email: row.email, displayName: row.display_name, expires: Number(row.expires)};
}

export async function deleteAuthSession(tokenHash: string) {
  await ensureSchema();
  await query('DELETE FROM auth_sessions WHERE token_hash = $1', [tokenHash]);
}

export async function getState(owner: string): Promise<State> {
  await ensureSchema();
  const result = await query<StudioRow>('SELECT data, version FROM studios WHERE owner = $1', [owner]);
  return result.rows[0] ? normalize(result.rows[0].data as State) : empty();
}

export async function mutate(owner: string, fn: (state: State) => State): Promise<State> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'INSERT INTO studios(owner, data, version) VALUES($1, $2::jsonb, 0) ON CONFLICT(owner) DO NOTHING',
      [owner, JSON.stringify(empty())],
    );
    const result = await client.query<StudioRow>('SELECT data, version FROM studios WHERE owner = $1 FOR UPDATE', [owner]);
    const row = result.rows[0];
    if (!row) throw new Error('No se pudo abrir la agenda.');
    const next = fn(normalize(row.data as State));
    await client.query('UPDATE studios SET data = $1::jsonb, version = version + 1 WHERE owner = $2', [JSON.stringify(next), owner]);
    await client.query('COMMIT');
    return next;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function listOwners(): Promise<string[]> {
  await ensureSchema();
  const result = await query<{owner: string}>('SELECT owner FROM studios ORDER BY owner');
  return result.rows.map(row => row.owner);
}

export async function findShop(slug: string): Promise<ShopRow | null> {
  if (!/^[a-z][a-z0-9-]{2,49}$/.test(slug) || slug === 'demo') return null;
  await ensureSchema();
  const result = await query<ShopRow>('SELECT owner FROM booking_shops WHERE slug = $1', [slug]);
  return result.rows[0] ?? null;
}

export async function queryShopByOwner(owner: string): Promise<{slug: string; owner: string} | null> {
  await ensureSchema();
  const result = await query<{slug: string; owner: string}>('SELECT slug, owner FROM booking_shops WHERE owner = $1', [owner]);
  return result.rows[0] ?? null;
}

export async function ensureShop(owner: string, slug: string) {
  await ensureSchema();
  await query('INSERT INTO booking_shops(slug, owner) VALUES($1, $2) ON CONFLICT(slug) DO NOTHING', [slug, owner]);
  const result = await query<ShopRow>('SELECT owner FROM booking_shops WHERE slug = $1', [slug]);
  return result.rows[0] ?? null;
}

export async function createBookingSession(hash: string, owner: string, expires: number) {
  await ensureSchema();
  await query('INSERT INTO booking_sessions(hash, owner, expires) VALUES($1, $2, $3)', [hash, owner, expires]);
}

export async function getBookingSession(hash: string, owner: string) {
  await ensureSchema();
  const result = await query<{expires: string}>('SELECT expires FROM booking_sessions WHERE hash = $1 AND owner = $2', [hash, owner]);
  return result.rows[0] ? {expires: Number(result.rows[0].expires)} : null;
}

export async function checkRateLimit(key: string, expires: number, max: number) {
  await ensureSchema();
  const result = await query<{count: number}>(
    `INSERT INTO public_limits(key, expires, count) VALUES($1, $2, 1)
     ON CONFLICT(key) DO UPDATE SET count = public_limits.count + 1
     RETURNING count`,
    [key, expires],
  );
  return Number(result.rows[0]?.count ?? max + 1) <= max;
}

export async function cleanupExpired(now: number) {
  await ensureSchema();
  await query('DELETE FROM public_limits WHERE expires < $1', [now - 3600]);
  await query('DELETE FROM booking_sessions WHERE expires < $1', [now - 3600]);
}

export async function closePoolForTests() {
  if (pool) await pool.end();
  pool = undefined;
  schemaReady = undefined;
}
