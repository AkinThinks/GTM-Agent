export * from './schema/index.js';
export { getDb, getPool, createTenantDb, withTenantDb, closePool } from './client.js';
export type { Database } from './client.js';
export { RLS_SETUP_SQL, RLS_TEARDOWN_SQL } from './rls.js';
