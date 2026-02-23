import { pgTable, uuid, varchar, text, timestamp, jsonb, integer, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { users } from './users.js';

export const agentRuns = pgTable('agent_runs', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').references(() => users.id),
  input: text('input').notNull(),
  plan: jsonb('plan'),
  output: text('output'),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
  error: text('error'),
  totalTokens: integer('total_tokens').notNull().default(0),
  promptTokens: integer('prompt_tokens').notNull().default(0),
  completionTokens: integer('completion_tokens').notNull().default(0),
  estimatedCostCents: integer('estimated_cost_cents').notNull().default(0),
  checkpointData: jsonb('checkpoint_data'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('agent_runs_tenant_status_idx').on(table.tenantId, table.status),
]);

export const agentRunSteps = pgTable('agent_run_steps', {
  id: uuid('id').primaryKey().defaultRandom(),
  runId: uuid('run_id').notNull().references(() => agentRuns.id, { onDelete: 'cascade' }),
  stepIndex: integer('step_index').notNull(),
  toolId: varchar('tool_id', { length: 100 }).notNull(),
  action: varchar('action', { length: 100 }).notNull(),
  mode: varchar('mode', { length: 20 }).notNull(),
  input: jsonb('input').notNull(),
  output: jsonb('output'),
  error: text('error'),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
  durationMs: integer('duration_ms'),
  tokenCount: integer('token_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('agent_run_steps_run_idx').on(table.runId),
]);
