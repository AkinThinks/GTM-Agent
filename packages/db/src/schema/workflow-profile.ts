import { pgTable, uuid, varchar, timestamp, jsonb, integer, uniqueIndex, index } from 'drizzle-orm/pg-core';
import { tenants } from './tenants.js';

/** Living workflow profile per tenant — built during onboarding, evolves over time. */
export const workflowProfiles = pgTable('workflow_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  prospectingMethods: jsonb('prospecting_methods').notNull().default([]),
  outreachStyle: jsonb('outreach_style').notNull().default({}),
  inboundHandling: jsonb('inbound_handling').notNull().default({}),
  pipelineTracking: jsonb('pipeline_tracking').notNull().default({}),
  contentHabits: jsonb('content_habits').notNull().default({}),
  meetingScheduling: jsonb('meeting_scheduling').notNull().default({}),
  communicationPrefs: jsonb('communication_prefs').notNull().default({}),
  voiceProfile: jsonb('voice_profile').notNull().default({}),
  keyMetrics: jsonb('key_metrics').notNull().default([]),
  autonomyLevel: varchar('autonomy_level', { length: 50 }).notNull().default('supervised'),
  dashboardConfig: jsonb('dashboard_config').notNull().default({}),
  fullToolStack: jsonb('full_tool_stack').notNull().default({}),
  toolPreferences: jsonb('tool_preferences').notNull().default({}),
  contentCapabilities: jsonb('content_capabilities').notNull().default({}),
  contentCreationNeeds: jsonb('content_creation_needs').notNull().default({}),
  researchNeeds: jsonb('research_needs').notNull().default({}),
  monitoringNeeds: jsonb('monitoring_needs').notNull().default({}),
  administrativeTasks: jsonb('administrative_tasks').notNull().default({}),
  openEndedPriorities: jsonb('open_ended_priorities').notNull().default({}),
  agentObservations: jsonb('agent_observations').notNull().default([]),
  version: integer('version').notNull().default(1),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('workflow_profiles_tenant_idx').on(table.tenantId),
]);

/** Tracks how a tenant's workflow evolves over time. */
export const workflowProfileChanges = pgTable('workflow_profile_changes', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  field: varchar('field', { length: 100 }).notNull(),
  oldValue: jsonb('old_value'),
  newValue: jsonb('new_value'),
  changedBy: varchar('changed_by', { length: 50 }).notNull().default('user_manual'),
  changedAt: timestamp('changed_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('workflow_profile_changes_tenant_idx').on(table.tenantId, table.changedAt),
]);
