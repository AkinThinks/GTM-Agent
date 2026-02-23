import { pgTable, uuid, varchar, text, timestamp, integer, boolean, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

export const monitoringWatches = pgTable('monitoring_watches', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  watchType: varchar('watch_type', { length: 50 }).notNull(),
  targetUrl: text('target_url'),
  targetDescription: text('target_description').notNull(),
  checkFrequency: varchar('check_frequency', { length: 20 }).notNull().default('daily'),
  lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
  alertsCount: integer('alerts_count').notNull().default(0),
  status: varchar('status', { length: 20 }).notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('monitoring_watches_tenant_status_idx').on(table.tenantId, table.status),
]);

export const monitoringAlerts = pgTable('monitoring_alerts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  watchId: uuid('watch_id').notNull().references(() => monitoringWatches.id, { onDelete: 'cascade' }),
  alertText: text('alert_text').notNull(),
  evidenceUrl: text('evidence_url'),
  evidenceScreenshot: text('evidence_screenshot'),
  severity: varchar('severity', { length: 20 }).notNull().default('info'),
  acknowledged: boolean('acknowledged').notNull().default(false),
  acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('monitoring_alerts_tenant_created_idx').on(table.tenantId, table.createdAt),
  index('monitoring_alerts_watch_idx').on(table.watchId),
]);
