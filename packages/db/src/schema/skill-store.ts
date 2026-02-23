import { pgTable, uuid, varchar, text, timestamp, jsonb, integer, boolean, numeric, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/** Skill catalog — global skills (official/community) + custom per-tenant skills. */
export const skills = pgTable('skills', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull(),
  description: text('description').notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  creator: varchar('creator', { length: 50 }).notNull().default('official'),
  creatorTenantId: uuid('creator_tenant_id').references(() => tenants.id, { onDelete: 'set null' }),
  version: integer('version').notNull().default(1),
  openclawToolName: varchar('openclaw_tool_name', { length: 255 }),
  config: jsonb('config').notNull().default({}),
  isPublished: boolean('is_published').notNull().default(false),
  installCount: integer('install_count').notNull().default(0),
  averageRating: numeric('average_rating', { precision: 3, scale: 2 }),
  tags: jsonb('tags').notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('skills_slug_idx').on(table.slug),
  index('skills_category_published_idx').on(table.category, table.isPublished),
]);

/** Per-tenant skill installations. */
export const skillInstallations = pgTable('skill_installations', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  skillId: uuid('skill_id').notNull().references(() => skills.id, { onDelete: 'cascade' }),
  config: jsonb('config').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  installedAt: timestamp('installed_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('skill_installations_tenant_skill_idx').on(table.tenantId, table.skillId),
]);

/** Skill reviews — tenant-scoped. */
export const skillReviews = pgTable('skill_reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  skillId: uuid('skill_id').notNull().references(() => skills.id, { onDelete: 'cascade' }),
  rating: integer('rating').notNull(),
  reviewText: text('review_text').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('skill_reviews_skill_idx').on(table.skillId),
]);
