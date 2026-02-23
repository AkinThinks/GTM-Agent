import { pgTable, uuid, varchar, timestamp, integer, date, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/** OpenClaw desktop/browser compute sessions — for billing metering. */
export const computeSessions = pgTable('compute_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  sessionType: varchar('session_type', { length: 20 }).notNull().default('desktop'),
  openclawSessionId: varchar('openclaw_session_id', { length: 255 }).notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  activeMinutes: integer('active_minutes').notNull().default(0),
  status: varchar('status', { length: 20 }).notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('compute_sessions_tenant_started_idx').on(table.tenantId, table.startedAt),
  index('compute_sessions_tenant_status_idx').on(table.tenantId, table.status),
]);

/** Aggregated daily compute usage per tenant — for billing dashboard. */
export const dailyComputeUsage = pgTable('daily_compute_usage', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  totalMinutes: integer('total_minutes').notNull().default(0),
  limitMinutes: integer('limit_minutes').notNull().default(0),
  sessionsCount: integer('sessions_count').notNull().default(0),
  peakConcurrent: integer('peak_concurrent').notNull().default(0),
  overageMinutes: integer('overage_minutes').notNull().default(0),
}, (table) => [
  uniqueIndex('daily_compute_usage_tenant_date_idx').on(table.tenantId, table.date),
]);
