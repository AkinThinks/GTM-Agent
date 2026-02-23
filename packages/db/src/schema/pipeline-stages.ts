import { pgTable, uuid, varchar, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { contacts } from './contacts.js';
import { campaigns } from './campaigns.js';

export const pipelineStages = pgTable('pipeline_stages', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  contactId: uuid('contact_id').notNull().references(() => contacts.id, { onDelete: 'cascade' }),
  stage: varchar('stage', { length: 30 }).notNull(),
  enteredAt: timestamp('entered_at', { withTimezone: true }).notNull().defaultNow(),
  exitedAt: timestamp('exited_at', { withTimezone: true }),
  campaignId: uuid('campaign_id').references(() => campaigns.id),
  metadata: jsonb('metadata').notNull().default({}),
}, (table) => [
  index('pipeline_stages_tenant_stage_idx').on(table.tenantId, table.stage),
  index('pipeline_stages_contact_idx').on(table.contactId),
]);
