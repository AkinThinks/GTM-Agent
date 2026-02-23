import { pgTable, uuid, varchar, text, timestamp, jsonb, integer, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';
import { contacts } from './contacts.js';

/** Inbound leads captured via webhooks, forms, JS snippet, or manual entry. */
export const inboundLeads = pgTable('inbound_leads', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  source: varchar('source', { length: 50 }).notNull(),
  contactId: uuid('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  email: varchar('email', { length: 255 }),
  name: varchar('name', { length: 255 }),
  company: varchar('company', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  formData: jsonb('form_data').notNull().default({}),
  enrichmentData: jsonb('enrichment_data').notNull().default({}),
  icpScore: integer('icp_score'),
  qualificationTier: varchar('qualification_tier', { length: 50 }).notNull().default('unqualified'),
  responseTimeSeconds: integer('response_time_seconds'),
  responseContent: text('response_content'),
  outcome: varchar('outcome', { length: 50 }).notNull().default('new'),
  visitorId: varchar('visitor_id', { length: 100 }),
  pageViews: jsonb('page_views').notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('inbound_leads_tenant_tier_idx').on(table.tenantId, table.qualificationTier),
  index('inbound_leads_tenant_created_idx').on(table.tenantId, table.createdAt),
]);

/** Anonymous website visitors tracked via JS snippet, linked to leads on identification. */
export const visitorSessions = pgTable('visitor_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  visitorId: varchar('visitor_id', { length: 100 }).notNull(),
  pages: jsonb('pages').notNull().default([]),
  referrer: text('referrer'),
  utm: jsonb('utm').notNull().default({}),
  firstSeen: timestamp('first_seen', { withTimezone: true }).notNull().defaultNow(),
  lastSeen: timestamp('last_seen', { withTimezone: true }).notNull().defaultNow(),
  identifiedLeadId: uuid('identified_lead_id').references(() => inboundLeads.id, { onDelete: 'set null' }),
}, (table) => [
  index('visitor_sessions_tenant_visitor_idx').on(table.tenantId, table.visitorId),
]);
