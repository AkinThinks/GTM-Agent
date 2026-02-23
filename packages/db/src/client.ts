import pg from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema/index.js';
import { createLogger } from '@gtm/shared';

const logger = createLogger('db');

export type Database = NodePgDatabase<typeof schema>;

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env['DATABASE_URL'];
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required');
    }
    const isRemote = connectionString.includes('supabase.com') || connectionString.includes('neon.tech');
    pool = new pg.Pool({
      connectionString,
      max: Number(process.env['DATABASE_POOL_SIZE'] ?? 20),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ...(isRemote ? { ssl: { rejectUnauthorized: false } } : {}),
    });

    pool.on('error', (err) => {
      logger.error({ err }, 'Unexpected pool error');
    });
  }
  return pool;
}

export function getDb(): Database {
  return drizzle(getPool(), { schema });
}

export async function createTenantDb(tenantId: string) {
  const p = getPool();
  const client = await p.connect();

  await client.query(`SET app.tenant_id = '${tenantId}'`);

  const db: Database = drizzle(client, { schema });

  return {
    db,
    release: () => {
      client.release();
    },
  };
}

export async function withTenantDb<T>(
  tenantId: string,
  fn: (db: Database) => Promise<T>,
): Promise<T> {
  const { db, release } = await createTenantDb(tenantId);
  try {
    return await fn(db);
  } finally {
    release();
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
