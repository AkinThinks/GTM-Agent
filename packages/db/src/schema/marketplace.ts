import { pgTable, uuid, varchar, text, timestamp, jsonb, integer, boolean, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/** Global catalog of software tools the agent can recommend and operate. No tenantId — visible to all. */
export const marketplaceListings = pgTable('marketplace_listings', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull(),
  description: text('description').notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  pricingTier: varchar('pricing_tier', { length: 50 }).notNull(),
  pricingDetails: text('pricing_details'),
  websiteUrl: varchar('website_url', { length: 500 }).notNull(),
  logoUrl: varchar('logo_url', { length: 500 }),
  affiliateUrl: varchar('affiliate_url', { length: 500 }),
  compatibilityScore: integer('compatibility_score').notNull().default(3),
  compatibilityNotes: text('compatibility_notes'),
  linkedSkillId: uuid('linked_skill_id'),
  isActive: boolean('is_active').notNull().default(true),
  tags: jsonb('tags').notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('marketplace_listings_slug_idx').on(table.slug),
  index('marketplace_listings_category_active_idx').on(table.category, table.isActive),
]);

/** Agent experience reviews — tenant-scoped. */
export const marketplaceReviews = pgTable('marketplace_reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  listingId: uuid('listing_id').notNull().references(() => marketplaceListings.id, { onDelete: 'cascade' }),
  rating: integer('rating').notNull(),
  reviewText: text('review_text').notNull(),
  reviewType: varchar('review_type', { length: 50 }).notNull().default('compatibility'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('marketplace_reviews_listing_idx').on(table.listingId),
]);

/** Recommendation log — when the agent recommends a tool to a user. */
export const marketplaceRecommendations = pgTable('marketplace_recommendations', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  listingId: uuid('listing_id').notNull().references(() => marketplaceListings.id, { onDelete: 'cascade' }),
  trigger: varchar('trigger', { length: 100 }).notNull(),
  triggerDetails: text('trigger_details'),
  alternatives: jsonb('alternatives').notNull().default([]),
  outcome: varchar('outcome', { length: 50 }).notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('marketplace_recommendations_tenant_idx').on(table.tenantId, table.createdAt),
]);

/** Setup session tracking — when the agent sets up a tool for the user. */
export const marketplaceSetupSessions = pgTable('marketplace_setup_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  listingId: uuid('listing_id').notNull().references(() => marketplaceListings.id, { onDelete: 'cascade' }),
  browserSessionId: uuid('browser_session_id'),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
  stepsCompleted: jsonb('steps_completed').notNull().default([]),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (table) => [
  index('marketplace_setup_sessions_tenant_idx').on(table.tenantId),
]);
