import { pgTable, uuid, varchar, text, timestamp, integer, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { contacts } from './contacts.js';
import { campaigns } from './campaigns.js';

export const files = pgTable('files', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 500 }).notNull(),
  fileType: varchar('file_type', { length: 20 }).notNull(),
  storagePath: text('storage_path').notNull(),
  fileSizeBytes: integer('file_size_bytes').notNull().default(0),
  createdBy: varchar('created_by', { length: 20 }).notNull().default('agent'),
  relatedTaskId: uuid('related_task_id'),
  relatedContactId: uuid('related_contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  relatedCampaignId: uuid('related_campaign_id').references(() => campaigns.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('files_tenant_created_idx').on(table.tenantId, table.createdAt),
]);
