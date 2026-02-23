import { pgTable, uuid, varchar, text, timestamp, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { contacts } from './contacts.js';
import { campaigns } from './campaigns.js';

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'set null' }),
  channel: varchar('channel', { length: 30 }).notNull(),
  direction: varchar('direction', { length: 20 }).notNull(),
  content: text('content').notNull(),
  subject: varchar('subject', { length: 500 }),
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  openedAt: timestamp('opened_at', { withTimezone: true }),
  repliedAt: timestamp('replied_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('messages_tenant_contact_idx').on(table.tenantId, table.contactId),
  index('messages_tenant_campaign_idx').on(table.tenantId, table.campaignId),
]);
