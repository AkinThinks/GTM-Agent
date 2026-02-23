import { pgTable, uuid, varchar, text, jsonb, boolean, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/**
 * Webhook Endpoints — each tenant gets unique inbound webhook URLs.
 * External tools POST events to these URLs to trigger agent actions.
 */
export const webhookEndpoints = pgTable('webhook_endpoints', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),

  // Identification
  name: varchar('name', { length: 200 }).notNull(),
  description: text('description'),
  slug: varchar('slug', { length: 100 }).notNull(), // URL path: /webhooks/{tenantId}/{slug}
  secret: varchar('secret', { length: 256 }).notNull(), // HMAC signing secret

  // Configuration
  isActive: boolean('is_active').default(true).notNull(),
  source: varchar('source', { length: 100 }), // Which external tool sends to this endpoint (hubspot, stripe, etc.)
  eventFilters: jsonb('event_filters').$type<string[]>(), // Only process these event types (e.g., ['contact.created', 'deal.won'])

  // Actions — what happens when a webhook arrives
  actions: jsonb('actions').$type<Array<{
    type: 'trigger_agent' | 'run_playbook' | 'update_contact' | 'forward_webhook' | 'custom_script';
    config: Record<string, unknown>;
  }>>(),

  // Stats
  totalReceived: integer('total_received').default(0),
  totalProcessed: integer('total_processed').default(0),
  totalFailed: integer('total_failed').default(0),
  lastReceivedAt: timestamp('last_received_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_webhook_endpoints_tenant').on(table.tenantId),
  index('idx_webhook_endpoints_slug').on(table.tenantId, table.slug),
]);

/**
 * Webhook Events — log of all received and sent webhook events.
 */
export const webhookEvents = pgTable('webhook_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  endpointId: uuid('endpoint_id').references(() => webhookEndpoints.id, { onDelete: 'cascade' }),

  direction: varchar('direction', { length: 10 }).notNull(), // 'inbound' or 'outbound'
  eventType: varchar('event_type', { length: 100 }),
  source: varchar('source', { length: 100 }), // External tool that sent/received

  // Payload
  headers: jsonb('headers').$type<Record<string, string>>(),
  body: jsonb('body'),
  signatureValid: boolean('signature_valid'),

  // Processing
  status: varchar('status', { length: 20 }).default('received').notNull(), // received, processing, processed, failed, skipped
  processingError: text('processing_error'),
  responseStatus: integer('response_status'),
  processingDurationMs: integer('processing_duration_ms'),

  // For outbound webhooks
  targetUrl: text('target_url'),
  retryCount: integer('retry_count').default(0),
  nextRetryAt: timestamp('next_retry_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('idx_webhook_events_tenant').on(table.tenantId),
  index('idx_webhook_events_endpoint').on(table.endpointId),
  index('idx_webhook_events_created').on(table.createdAt),
]);

/**
 * Outbound Webhook Subscriptions — push data from agent to external tools.
 */
export const webhookSubscriptions = pgTable('webhook_subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 200 }).notNull(),
  targetUrl: text('target_url').notNull(),
  secret: varchar('secret', { length: 256 }), // For signing outbound payloads

  // Which internal events to push
  eventTypes: jsonb('event_types').$type<string[]>().notNull(), // e.g., ['run.completed', 'contact.enriched', 'campaign.sent']

  isActive: boolean('is_active').default(true).notNull(),
  headers: jsonb('headers').$type<Record<string, string>>(), // Custom headers to include

  // Stats
  totalSent: integer('total_sent').default(0),
  totalFailed: integer('total_failed').default(0),
  lastSentAt: timestamp('last_sent_at'),
  lastError: text('last_error'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_webhook_subscriptions_tenant').on(table.tenantId),
]);
