import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { createLogger } from '@gtm/shared';
import { RLS_SETUP_SQL } from './rls.js';

const logger = createLogger('db-migrate');

/**
 * Runs Drizzle migrations and sets up RLS policies.
 *
 * Usage:
 *   DATABASE_URL=postgresql://... tsx packages/db/src/migrate.ts
 *
 * Or via workspace script:
 *   pnpm db:migrate
 */
async function main(): Promise<void> {
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is required');
    process.exit(1);
  }

  logger.info('Starting database migration');

  const pool = new pg.Pool({ connectionString: databaseUrl });

  try {
    // 1. Enable pgvector extension
    const client = await pool.connect();
    try {
      await client.query('CREATE EXTENSION IF NOT EXISTS vector');
      logger.info('pgvector extension enabled');
    } finally {
      client.release();
    }

    // 2. Run Drizzle migrations
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: './drizzle' });
    logger.info('Schema migrations complete');

    // 3. Set up RLS policies
    const rlsClient = await pool.connect();
    try {
      await rlsClient.query(RLS_SETUP_SQL);
      logger.info('RLS policies applied');
    } catch (error) {
      // Policies may already exist — that's OK
      logger.warn({ error }, 'RLS setup warning (policies may already exist)');
    } finally {
      rlsClient.release();
    }

    console.log('Migration complete.');
  } catch (error) {
    logger.fatal({ error }, 'Migration failed');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
