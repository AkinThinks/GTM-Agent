import { pgTable, uuid, varchar, text, jsonb, boolean, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { users } from './users.js';

/**
 * Team Invites — invite members to join a tenant workspace.
 */
export const teamInvites = pgTable('team_invites', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  invitedByUserId: uuid('invited_by_user_id').references(() => users.id).notNull(),

  email: varchar('email', { length: 320 }).notNull(),
  role: varchar('role', { length: 20 }).notNull(), // owner, admin, manager, operator, viewer
  token: varchar('token', { length: 128 }).notNull(),

  status: varchar('status', { length: 20 }).default('pending').notNull(), // pending, accepted, expired, revoked
  expiresAt: timestamp('expires_at').notNull(),
  acceptedAt: timestamp('accepted_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('idx_team_invites_tenant').on(table.tenantId),
  uniqueIndex('idx_team_invites_token').on(table.token),
]);

/**
 * Role Permissions — granular permission definitions per role per tenant.
 * Allows tenants to customize what each role can do.
 */
export const rolePermissions = pgTable('role_permissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  role: varchar('role', { length: 20 }).notNull(),

  permissions: jsonb('permissions').$type<{
    // Agent capabilities
    canRunAgent: boolean;
    canViewRuns: boolean;
    canApproveActions: boolean;
    canCancelRuns: boolean;

    // Integration management
    canManageConnectors: boolean;
    canViewConnectors: boolean;
    canManageWebhooks: boolean;
    canManageCustomTools: boolean;

    // Campaign & playbook management
    canManageCampaigns: boolean;
    canRunCampaigns: boolean;
    canManagePlaybooks: boolean;
    canRunPlaybooks: boolean;

    // Contact management
    canViewContacts: boolean;
    canEditContacts: boolean;
    canExportContacts: boolean;
    canDeleteContacts: boolean;

    // Workspace admin
    canManageTeam: boolean;
    canManageBilling: boolean;
    canManageSettings: boolean;
    canViewAuditLog: boolean;
    canManageApiKeys: boolean;

    // Browser & sandbox
    canUseBrowser: boolean;
    canManageBrowserSessions: boolean;
  }>().notNull(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('idx_role_permissions_tenant_role').on(table.tenantId, table.role),
]);

/**
 * API Keys — programmatic access tokens for developers and automation.
 */
export const apiKeys = pgTable('api_keys', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  createdByUserId: uuid('created_by_user_id').references(() => users.id).notNull(),

  name: varchar('name', { length: 200 }).notNull(),
  keyPrefix: varchar('key_prefix', { length: 12 }).notNull(), // First 8 chars for identification (sp_live_xxxx)
  keyHash: varchar('key_hash', { length: 128 }).notNull(), // SHA-256 hash of the full key

  // Permissions scope
  scopes: jsonb('scopes').$type<string[]>().notNull(), // e.g., ['agent:run', 'contacts:read', 'webhooks:manage']
  role: varchar('role', { length: 20 }).default('operator'), // Inherits role-level permissions

  isActive: boolean('is_active').default(true).notNull(),
  expiresAt: timestamp('expires_at'),
  lastUsedAt: timestamp('last_used_at'),
  totalRequests: jsonb('total_requests').default('0'),

  // Rate limiting
  rateLimitPerMinute: jsonb('rate_limit_per_minute').default('60'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  revokedAt: timestamp('revoked_at'),
}, (table) => [
  index('idx_api_keys_tenant').on(table.tenantId),
  uniqueIndex('idx_api_keys_prefix').on(table.keyPrefix),
  index('idx_api_keys_hash').on(table.keyHash),
]);

/**
 * Audit Log — immutable record of all significant actions.
 */
export const auditLog = pgTable('audit_log', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),

  // Who
  actorType: varchar('actor_type', { length: 20 }).notNull(), // 'user', 'agent', 'api_key', 'webhook', 'system'
  actorId: varchar('actor_id', { length: 128 }), // userId, apiKeyId, agentRunId, etc.
  actorName: varchar('actor_name', { length: 200 }),
  actorIp: varchar('actor_ip', { length: 45 }),

  // What
  action: varchar('action', { length: 100 }).notNull(), // e.g., 'connector.created', 'campaign.launched', 'contact.exported', 'team.invite_sent'
  resourceType: varchar('resource_type', { length: 50 }), // 'connector', 'campaign', 'contact', 'webhook', 'agent_run', etc.
  resourceId: varchar('resource_id', { length: 128 }),
  resourceName: varchar('resource_name', { length: 200 }),

  // Details
  description: text('description'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>(), // Additional context
  previousState: jsonb('previous_state'), // For updates, what it was before
  newState: jsonb('new_state'), // For updates, what it became

  // Channel info
  channel: varchar('channel', { length: 30 }), // 'web', 'api', 'slack', 'whatsapp', 'agent'

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  index('idx_audit_log_tenant').on(table.tenantId),
  index('idx_audit_log_action').on(table.action),
  index('idx_audit_log_created').on(table.createdAt),
  index('idx_audit_log_actor').on(table.actorType, table.actorId),
  index('idx_audit_log_resource').on(table.resourceType, table.resourceId),
]);
