import { pgTable, uuid, varchar, text, timestamp, jsonb, integer, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

export const onboardingState = pgTable('onboarding_state', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  currentStep: integer('current_step').notNull().default(1),

  // Step 1: Tools
  selectedTools: jsonb('selected_tools').notNull().default([]),

  // Step 2: ICP & Goals
  icpRaw: text('icp_raw'),
  icpStructured: jsonb('icp_structured'),
  goals: jsonb('goals').notNull().default([]),

  // Step 3: Voice & Brand
  voiceSamples: jsonb('voice_samples').notNull().default([]),
  voiceStyle: varchar('voice_style', { length: 100 }),

  // Step 4: Boundaries & Risk
  riskProfile: jsonb('risk_profile').notNull().default({}),
  approvalRules: jsonb('approval_rules').notNull().default({}),
  dailyCaps: jsonb('daily_caps').notNull().default({}),

  // Step 5: Channels
  primaryChannel: varchar('primary_channel', { length: 50 }),
  secondaryChannels: jsonb('secondary_channels').notNull().default([]),

  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('onboarding_state_tenant_idx').on(table.tenantId),
]);
