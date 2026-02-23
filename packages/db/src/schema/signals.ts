import { pgTable, uuid, varchar, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { contacts } from './contacts.js';

export const signals = pgTable('signals', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(),
  source: varchar('source', { length: 100 }),
  data: jsonb('data').notNull().default({}),
  contactId: uuid('contact_id').references(() => contacts.id),
  actionsTaken: jsonb('actions_taken').notNull().default([]),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('signals_tenant_created_idx').on(table.tenantId, table.createdAt),
]);
