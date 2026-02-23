import { pgTable, uuid, varchar, text, timestamp, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

export const userTools = pgTable('user_tools', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  toolName: varchar('tool_name', { length: 255 }).notNull(),
  toolUrl: text('tool_url'),
  toolCategory: varchar('tool_category', { length: 50 }).notNull().default('other'),
  accessStatus: varchar('access_status', { length: 30 }).notNull().default('active'),
  agentProficiency: varchar('agent_proficiency', { length: 20 }).notNull().default('learning'),
  usageFrequency: varchar('usage_frequency', { length: 20 }),
  addedBy: varchar('added_by', { length: 30 }),
  notes: text('notes'),
  firstUsedAt: timestamp('first_used_at', { withTimezone: true }),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('user_tools_tenant_idx').on(table.tenantId),
  uniqueIndex('user_tools_tenant_name_idx').on(table.tenantId, table.toolName),
]);
