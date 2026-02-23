import { pgTable, uuid, varchar, text, timestamp, jsonb, date, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

export const briefings = pgTable('briefings', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  type: varchar('type', { length: 20 }).notNull().default('morning'),
  content: jsonb('content').notNull(),
  deliveryStatus: varchar('delivery_status', { length: 20 }).notNull().default('pending'),
  deliveredVia: varchar('delivered_via', { length: 50 }),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('briefings_tenant_date_idx').on(table.tenantId, table.date),
]);
