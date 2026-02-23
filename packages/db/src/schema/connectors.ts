import { pgTable, uuid, varchar, text, jsonb, boolean, integer, timestamp, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/**
 * Connector Catalog — every available integration in the marketplace.
 * Pre-built ones are seeded; users can also register custom API connectors.
 */
export const connectorCatalog = pgTable('connector_catalog', {
  id: varchar('id', { length: 100 }).primaryKey(), // e.g., 'hubspot', 'salesforce', 'custom_api_xyz'
  name: varchar('name', { length: 200 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 50 }).notNull(), // crm, enrichment, email, ads, social, analytics, seo, content, scheduling, chat, intent, browser, custom
  subcategory: varchar('subcategory', { length: 50 }),

  // Auth configuration
  authType: varchar('auth_type', { length: 30 }).notNull(), // api_key, oauth2, basic, bearer, webhook, none, custom
  authConfig: jsonb('auth_config').$type<{
    oauth2?: { authUrl: string; tokenUrl: string; scopes: string[]; pkce?: boolean };
    apiKey?: { headerName: string; prefix?: string };
    basic?: { usernameField: string; passwordField: string };
    custom?: { fields: Array<{ key: string; label: string; type: 'text' | 'password' | 'url'; required: boolean }> };
  }>(),

  // Capabilities this connector provides (pre-built connectors define them)
  capabilities: jsonb('capabilities').$type<Array<{
    id: string;
    name: string;
    description: string;
    inputSchema: Record<string, unknown>; // JSON Schema
    outputSchema?: Record<string, unknown>;
    costTier: 'free' | 'low' | 'medium' | 'high';
    approvalRequired: boolean;
    rateLimits?: { maxPerMinute: number; maxPerHour: number };
  }>>(),

  // Custom API connector definition (for user-created connectors)
  apiConfig: jsonb('api_config').$type<{
    baseUrl: string;
    defaultHeaders?: Record<string, string>;
    endpoints: Array<{
      id: string;
      name: string;
      method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
      path: string;
      inputMapping?: Record<string, string>; // field → location (body.field, query.field, path.field, header.field)
      outputMapping?: Record<string, string>;
      bodyType?: 'json' | 'form' | 'xml';
    }>;
  }>(),

  // Metadata
  logoUrl: text('logo_url'),
  docsUrl: text('docs_url'),
  websiteUrl: text('website_url'),
  isBuiltIn: boolean('is_built_in').default(false).notNull(), // Pre-built vs user-created
  isPublic: boolean('is_public').default(false).notNull(), // Visible to all tenants in marketplace
  createdByTenantId: uuid('created_by_tenant_id').references(() => tenants.id),
  popularity: integer('popularity').default(0), // Usage count across tenants

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/**
 * Tenant Connector Instances — when a tenant connects to a specific connector.
 * One tenant can have multiple instances of the same connector (e.g., multiple HubSpot portals).
 */
export const tenantConnectors = pgTable('tenant_connectors', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  connectorId: varchar('connector_id', { length: 100 }).references(() => connectorCatalog.id).notNull(),

  // Instance-specific
  displayName: varchar('display_name', { length: 200 }), // User-facing label, e.g., "HubSpot — Production Portal"
  status: varchar('status', { length: 20 }).default('pending').notNull(), // pending, connected, error, disabled, expired
  credentials: jsonb('credentials'), // Encrypted at application layer
  oauthTokens: jsonb('oauth_tokens').$type<{
    accessToken: string;
    refreshToken?: string;
    expiresAt?: string;
    scope?: string;
  }>(),
  config: jsonb('config').$type<Record<string, unknown>>(), // Per-instance settings (subdomain, region, etc.)

  // Health & usage
  lastHealthCheck: timestamp('last_health_check'),
  lastError: text('last_error'),
  totalApiCalls: integer('total_api_calls').default(0),
  lastUsedAt: timestamp('last_used_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('idx_tenant_connectors_tenant').on(table.tenantId),
  index('idx_tenant_connectors_connector').on(table.connectorId),
]);

/**
 * Connector OAuth States — CSRF protection for OAuth2 flows.
 */
export const connectorOAuthStates = pgTable('connector_oauth_states', {
  state: varchar('state', { length: 128 }).primaryKey(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  connectorId: varchar('connector_id', { length: 100 }).notNull(),
  redirectUri: text('redirect_uri').notNull(),
  codeVerifier: text('code_verifier'), // For PKCE
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
