import { pgTable, uuid, varchar, text, timestamp, jsonb, integer, boolean, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { contacts } from './contacts.js';
import { campaigns } from './campaigns.js';

export const tasks = pgTable('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 500 }).notNull(),
  description: text('description').notNull().default(''),
  type: varchar('type', { length: 50 }).notNull().default('other'),
  status: varchar('status', { length: 50 }).notNull().default('queued'),
  priority: varchar('priority', { length: 20 }).notNull().default('normal'),
  source: varchar('source', { length: 50 }).notNull().default('user_request'),
  result: jsonb('result'),
  resultSummary: text('result_summary'),
  deliverables: jsonb('deliverables'),
  relatedContactId: uuid('related_contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  relatedCampaignId: uuid('related_campaign_id').references(() => campaigns.id, { onDelete: 'set null' }),
  requiresApproval: boolean('requires_approval').notNull().default(false),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  approvedBy: varchar('approved_by', { length: 255 }),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  estimatedDurationMinutes: integer('estimated_duration_minutes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('tasks_tenant_status_idx').on(table.tenantId, table.status),
  index('tasks_tenant_created_idx').on(table.tenantId, table.createdAt),
]);

export const taskUpdates = pgTable('task_updates', {
  id: uuid('id').primaryKey().defaultRandom(),
  taskId: uuid('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  updateText: text('update_text').notNull(),
  progressPct: integer('progress_pct').notNull().default(0),
  artifacts: jsonb('artifacts'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('task_updates_task_idx').on(table.taskId),
]);

export const activityLog = pgTable('activity_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  activityType: varchar('activity_type', { length: 100 }).notNull(),
  description: text('description').notNull(),
  channel: varchar('channel', { length: 100 }),
  relatedTaskId: uuid('related_task_id').references(() => tasks.id, { onDelete: 'set null' }),
  relatedContactId: uuid('related_contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  relatedCampaignId: uuid('related_campaign_id').references(() => campaigns.id, { onDelete: 'set null' }),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('activity_log_tenant_created_idx').on(table.tenantId, table.createdAt),
  index('activity_log_tenant_type_idx').on(table.tenantId, table.activityType),
]);
