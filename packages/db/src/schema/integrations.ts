import { pgTable, uuid, varchar, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

export const integrations = pgTable('integrations', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  providerId: varchar('provider_id', { length: 100 }).notNull(),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
  credentials: jsonb('credentials').notNull().default({}),
  config: jsonb('config').notNull().default({}),
  lastHealthCheck: timestamp('last_health_check', { withTimezone: true }),
  lastError: varchar('last_error', { length: 1000 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
