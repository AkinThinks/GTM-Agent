import { pgTable, uuid, varchar, timestamp, jsonb, integer, boolean, uniqueIndex } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/** Per-tenant briefing schedule preferences. */
export const briefingSettings = pgTable('briefing_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  morningEnabled: boolean('morning_enabled').notNull().default(true),
  morningTime: varchar('morning_time', { length: 10 }).notNull().default('08:00'),
  eveningEnabled: boolean('evening_enabled').notNull().default(false),
  eveningTime: varchar('evening_time', { length: 10 }).notNull().default('18:00'),
  weeklyEnabled: boolean('weekly_enabled').notNull().default(true),
  weeklyDay: integer('weekly_day').notNull().default(1), // 0=Sun, 1=Mon, ...
  weeklyTime: varchar('weekly_time', { length: 10 }).notNull().default('09:00'),
  deliveryChannels: jsonb('delivery_channels').notNull().default(['webchat']),
  timezone: varchar('timezone', { length: 50 }).notNull().default('America/New_York'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('briefing_settings_tenant_idx').on(table.tenantId),
]);
