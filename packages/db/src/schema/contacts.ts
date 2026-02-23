import { pgTable, uuid, varchar, text, timestamp, jsonb, integer, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

export const contacts = pgTable('contacts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  email: varchar('email', { length: 255 }),
  firstName: varchar('first_name', { length: 255 }),
  lastName: varchar('last_name', { length: 255 }),
  company: varchar('company', { length: 255 }),
  title: varchar('title', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  linkedinUrl: varchar('linkedin_url', { length: 500 }),
  website: varchar('website', { length: 500 }),
  industry: varchar('industry', { length: 255 }),
  companySize: varchar('company_size', { length: 50 }),
  location: varchar('location', { length: 255 }),
  leadScore: integer('lead_score').notNull().default(0),
  enrichmentData: jsonb('enrichment_data'),
  externalIds: jsonb('external_ids').notNull().default({}),
  tags: jsonb('tags').notNull().default([]),
  customFields: jsonb('custom_fields').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('contacts_tenant_email_idx').on(table.tenantId, table.email),
  index('contacts_tenant_company_idx').on(table.tenantId, table.company),
]);

export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  domain: varchar('domain', { length: 255 }),
  industry: varchar('industry', { length: 255 }),
  size: varchar('size', { length: 50 }),
  revenue: varchar('revenue', { length: 100 }),
  location: varchar('location', { length: 255 }),
  description: text('description'),
  linkedinUrl: varchar('linkedin_url', { length: 500 }),
  funding: varchar('funding', { length: 100 }),
  technologies: jsonb('technologies').notNull().default([]),
  externalIds: jsonb('external_ids').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('companies_tenant_domain_idx').on(table.tenantId, table.domain),
]);
