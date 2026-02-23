import { pgTable, uuid, varchar, text, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { contacts } from './contacts.js';
import { campaigns } from './campaigns.js';

export const contentPieces = pgTable('content_pieces', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  contentType: varchar('content_type', { length: 100 }).notNull(),
  title: varchar('title', { length: 500 }).notNull(),
  body: text('body').notNull().default(''),
  platform: varchar('platform', { length: 100 }),
  targetAudience: varchar('target_audience', { length: 255 }),
  status: varchar('status', { length: 50 }).notNull().default('draft'),
  publishedUrl: text('published_url'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  performanceMetrics: jsonb('performance_metrics'),
  createdWithTool: varchar('created_with_tool', { length: 100 }),
  sourceFiles: jsonb('source_files'),
  versions: jsonb('versions'),
  relatedTaskId: uuid('related_task_id'),
  relatedCampaignId: uuid('related_campaign_id').references(() => campaigns.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('content_pieces_tenant_status_idx').on(table.tenantId, table.status),
  index('content_pieces_tenant_type_idx').on(table.tenantId, table.contentType),
]);

export const researchReports = pgTable('research_reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  reportType: varchar('report_type', { length: 50 }).notNull(),
  title: varchar('title', { length: 500 }).notNull(),
  summary: text('summary').notNull().default(''),
  fullReport: jsonb('full_report'),
  sources: jsonb('sources'),
  relatedTaskId: uuid('related_task_id'),
  relatedContactId: uuid('related_contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('research_reports_tenant_created_idx').on(table.tenantId, table.createdAt),
]);
