import { pgTable, uuid, varchar, text, jsonb, boolean, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/**
 * Custom Tools — user-uploaded scripts that become agent capabilities.
 * Runs in a sandboxed Docker container per execution.
 */
export const customTools = pgTable('custom_tools', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 200 }).notNull(),
  description: text('description'),
  toolId: varchar('tool_id', { length: 100 }).notNull(), // Unique per tenant, used as capability ID

  // Runtime
  runtime: varchar('runtime', { length: 30 }).notNull(), // 'python3', 'node20', 'bash', 'deno'
  entrypoint: varchar('entrypoint', { length: 200 }).notNull(), // e.g., 'main.py', 'index.ts'
  sourceCode: text('source_code').notNull(), // The actual code
  dependencies: jsonb('dependencies').$type<string[]>(), // pip packages, npm packages, etc.

  // Schema — what the agent sees
  inputSchema: jsonb('input_schema').$type<Record<string, unknown>>(), // JSON Schema for tool input
  outputSchema: jsonb('output_schema').$type<Record<string, unknown>>(), // JSON Schema for tool output
  costTier: varchar('cost_tier', { length: 10 }).default('low'), // free, low, medium, high
  requiresApproval: boolean('requires_approval').default(false),

  // Sandbox limits
  maxExecutionMs: integer('max_execution_ms').default(30_000),
  maxMemoryMb: integer('max_memory_mb').default(256),
  allowNetwork: boolean('allow_network').default(false), // Can make outbound HTTP calls
  allowedDomains: jsonb('allowed_domains').$type<string[]>(), // Whitelist if network allowed
  envVars: jsonb('env_vars').$type<Record<string, string>>(), // Encrypted environment variables

  // State
  isActive: boolean('is_active').default(true).notNull(),
  version: integer('version').default(1).notNull(),
  lastExecutedAt: timestamp('last_executed_at'),
  totalExecutions: integer('total_executions').default(0),
  totalFailures: integer('total_failures').default(0),
  averageDurationMs: integer('average_duration_ms'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_custom_tools_tenant').on(table.tenantId),
  index('idx_custom_tools_tool_id').on(table.tenantId, table.toolId),
]);

/**
 * Custom Tool Executions — audit trail of every custom tool run.
 */
export const customToolExecutions = pgTable('custom_tool_executions', {
  id: uuid('id').defaultRandom().primaryKey(),
  toolId: uuid('tool_id').references(() => customTools.id, { onDelete: 'cascade' }).notNull(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  agentRunId: uuid('agent_run_id'), // Optional link to agent run that triggered it

  input: jsonb('input'),
  output: jsonb('output'),
  error: text('error'),
  status: varchar('status', { length: 20 }).notNull(), // success, failed, timeout, killed
  durationMs: integer('duration_ms'),
  memoryUsedMb: integer('memory_used_mb'),

  stdout: text('stdout'),
  stderr: text('stderr'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('idx_custom_tool_executions_tool').on(table.toolId),
  index('idx_custom_tool_executions_tenant').on(table.tenantId),
]);

/**
 * Browser Sessions — persistent browser automation sessions per tenant.
 * Agent can interact with web tools that lack APIs.
 */
export const browserSessions = pgTable('browser_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 200 }).notNull(),
  targetUrl: text('target_url'), // Starting URL
  status: varchar('status', { length: 20 }).default('idle').notNull(), // idle, active, navigating, error, closed

  // Session data
  cookies: jsonb('cookies'),
  localStorage: jsonb('local_storage'),
  sessionStorage: jsonb('session_storage'),
  viewport: jsonb('viewport').$type<{ width: number; height: number }>(),

  // Isolation
  proxyConfig: jsonb('proxy_config').$type<{ host: string; port: number; username?: string; password?: string }>(),
  userAgent: text('user_agent'),

  // Usage
  lastScreenshotUrl: text('last_screenshot_url'),
  lastActiveAt: timestamp('last_active_at'),
  totalActions: integer('total_actions').default(0),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_browser_sessions_tenant').on(table.tenantId),
]);
