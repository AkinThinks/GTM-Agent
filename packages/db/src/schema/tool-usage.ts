import { pgTable, uuid, varchar, timestamp, jsonb, integer, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/** Daily tool usage records — agent self-reports actions per tool. */
export const toolUsageRecords = pgTable('tool_usage_records', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  toolName: varchar('tool_name', { length: 100 }).notNull(),
  actionType: varchar('action_type', { length: 100 }).notNull(),
  count: integer('count').notNull().default(0),
  period: varchar('period', { length: 10 }).notNull(), // YYYY-MM-DD
  reportedAt: timestamp('reported_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('tool_usage_records_tenant_tool_period_idx').on(table.tenantId, table.toolName, table.period),
]);

/** Per-tenant thresholds for tool usage alerts. */
export const toolUsageThresholds = pgTable('tool_usage_thresholds', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  toolName: varchar('tool_name', { length: 100 }).notNull(),
  actionType: varchar('action_type', { length: 100 }).notNull(),
  maxDaily: integer('max_daily').notNull(),
  maxWeekly: integer('max_weekly').notNull(),
  warningPercent: integer('warning_percent').notNull().default(80),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('tool_usage_thresholds_tenant_idx').on(table.tenantId, table.toolName),
]);

/** Active alerts when usage exceeds thresholds. */
export const toolUsageAlerts = pgTable('tool_usage_alerts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  toolName: varchar('tool_name', { length: 100 }).notNull(),
  actionType: varchar('action_type', { length: 100 }).notNull(),
  currentCount: integer('current_count').notNull(),
  threshold: integer('threshold').notNull(),
  alertType: varchar('alert_type', { length: 50 }).notNull(),
  recommendedAlternatives: jsonb('recommended_alternatives').notNull().default([]),
  dismissedAt: timestamp('dismissed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('tool_usage_alerts_tenant_idx').on(table.tenantId, table.createdAt),
]);
