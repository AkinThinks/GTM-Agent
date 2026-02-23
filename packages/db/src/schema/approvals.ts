import { pgTable, uuid, varchar, text, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { agentRuns } from './agent-runs.js';
import { campaigns } from './campaigns.js';

export const approvals = pgTable('approvals', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  runId: uuid('run_id').references(() => agentRuns.id),
  stepId: uuid('step_id'),
  type: varchar('type', { length: 50 }).notNull(),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  payload: jsonb('payload').notNull(),
  reasoning: text('reasoning'),
  urgency: varchar('urgency', { length: 20 }).notNull().default('medium'),
  campaignId: uuid('campaign_id').references(() => campaigns.id),
  respondedBy: varchar('responded_by', { length: 255 }),
  respondedAt: timestamp('responded_at', { withTimezone: true }),
  comment: text('comment'),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('approvals_tenant_status_idx').on(table.tenantId, table.status),
  index('approvals_tenant_type_idx').on(table.tenantId, table.type),
]);
