import pg from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Definí DATABASE_URL antes de ejecutar la migración.');

const pool = new pg.Pool({connectionString, ssl: process.env.NODE_ENV === 'production' ? {rejectUnauthorized: false} : undefined});
try {
  await pool.query(`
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
  console.log('Barbapp: esquema Postgres listo.');
} finally {
  await pool.end();
}
