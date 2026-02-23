import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  jsonb,
  integer,
  boolean,
  real,
  index,
} from 'drizzle-orm/pg-core';
import { campaigns } from './campaigns.js';
import { contacts } from './contacts.js';

export const campaignVariants = pgTable('campaign_variants', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  isControl: boolean('is_control').notNull().default(false),
  trafficPercent: integer('traffic_percent').notNull().default(50),
  config: jsonb('config').notNull().default({}),
  metrics: jsonb('metrics').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('campaign_variants_campaign_idx').on(table.campaignId),
]);

export const campaignExperiments = pgTable('campaign_experiments', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).notNull().default('running'),
  winnerId: uuid('winner_id'),
  confidence: real('confidence'),
  sampleSize: integer('sample_size').notNull().default(0),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

export const variantAssignments = pgTable('variant_assignments', {
  id: uuid('id').primaryKey().defaultRandom(),
  experimentId: uuid('experiment_id').notNull().references(() => campaignExperiments.id, { onDelete: 'cascade' }),
  contactId: uuid('contact_id').notNull().references(() => contacts.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').notNull().references(() => campaignVariants.id, { onDelete: 'cascade' }),
  assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
  opened: boolean('opened').notNull().default(false),
  clicked: boolean('clicked').notNull().default(false),
  replied: boolean('replied').notNull().default(false),
  converted: boolean('converted').notNull().default(false),
}, (table) => [
  index('variant_assignments_experiment_idx').on(table.experimentId),
  index('variant_assignments_variant_idx').on(table.variantId),
  index('variant_assignments_contact_idx').on(table.contactId),
]);
