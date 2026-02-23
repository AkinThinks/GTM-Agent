import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, sql } from 'drizzle-orm';

const DEFAULT_DASHBOARD_CONFIG = {
  layout: 'default',
  widgets: ['pipeline', 'signals', 'campaigns', 'metrics'],
  refreshInterval: 300,
};

export const workflowProfileRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    const [profile] = await db
      .select()
      .from(schema.workflowProfiles)
      .where(eq(schema.workflowProfiles.tenantId, tenantId))
      .limit(1);

    return profile ?? null;
  }),

  create: protectedProcedure
    .input(z.object({
      prospectingMethods: z.record(z.unknown()).optional(),
      outreachStyle: z.record(z.unknown()).optional(),
      inboundHandling: z.record(z.unknown()).optional(),
      pipelineTracking: z.record(z.unknown()).optional(),
      contentHabits: z.record(z.unknown()).optional(),
      meetingScheduling: z.record(z.unknown()).optional(),
      communicationPrefs: z.record(z.unknown()).optional(),
      voiceProfile: z.record(z.unknown()).optional(),
      keyMetrics: z.record(z.unknown()).optional(),
      autonomyLevel: z.string().optional(),
      dashboardConfig: z.record(z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [created] = await db
        .insert(schema.workflowProfiles)
        .values({
          tenantId,
          ...(input.prospectingMethods && { prospectingMethods: input.prospectingMethods }),
          ...(input.outreachStyle && { outreachStyle: input.outreachStyle }),
          ...(input.inboundHandling && { inboundHandling: input.inboundHandling }),
          ...(input.pipelineTracking && { pipelineTracking: input.pipelineTracking }),
          ...(input.contentHabits && { contentHabits: input.contentHabits }),
          ...(input.meetingScheduling && { meetingScheduling: input.meetingScheduling }),
          ...(input.communicationPrefs && { communicationPrefs: input.communicationPrefs }),
          ...(input.voiceProfile && { voiceProfile: input.voiceProfile }),
          ...(input.keyMetrics && { keyMetrics: input.keyMetrics }),
          ...(input.autonomyLevel && { autonomyLevel: input.autonomyLevel }),
          ...(input.dashboardConfig && { dashboardConfig: input.dashboardConfig }),
        })
        .returning();

      return created;
    }),

  update: protectedProcedure
    .input(z.object({
      prospectingMethods: z.record(z.unknown()).optional(),
      outreachStyle: z.record(z.unknown()).optional(),
      inboundHandling: z.record(z.unknown()).optional(),
      pipelineTracking: z.record(z.unknown()).optional(),
      contentHabits: z.record(z.unknown()).optional(),
      meetingScheduling: z.record(z.unknown()).optional(),
      communicationPrefs: z.record(z.unknown()).optional(),
      voiceProfile: z.record(z.unknown()).optional(),
      keyMetrics: z.record(z.unknown()).optional(),
      autonomyLevel: z.string().optional(),
      dashboardConfig: z.record(z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Fetch current profile to diff changes
      const [current] = await db
        .select()
        .from(schema.workflowProfiles)
        .where(eq(schema.workflowProfiles.tenantId, tenantId))
        .limit(1);

      if (!current) {
        return null;
      }

      // Track changes for each modified field
      const fieldMap: Record<string, keyof typeof current> = {
        prospectingMethods: 'prospectingMethods',
        outreachStyle: 'outreachStyle',
        inboundHandling: 'inboundHandling',
        pipelineTracking: 'pipelineTracking',
        contentHabits: 'contentHabits',
        meetingScheduling: 'meetingScheduling',
        communicationPrefs: 'communicationPrefs',
        voiceProfile: 'voiceProfile',
        keyMetrics: 'keyMetrics',
        autonomyLevel: 'autonomyLevel',
        dashboardConfig: 'dashboardConfig',
      };

      const changeRecords: Array<{
        tenantId: string;
        field: string;
        oldValue: unknown;
        newValue: unknown;
        changedBy: string;
      }> = [];

      for (const [field, column] of Object.entries(fieldMap)) {
        if (input[field as keyof typeof input] !== undefined) {
          changeRecords.push({
            tenantId,
            field,
            oldValue: current[column] as unknown,
            newValue: input[field as keyof typeof input] as unknown,
            changedBy: ctx.userId ?? 'user_manual',
          });
        }
      }

      if (changeRecords.length > 0) {
        await db.insert(schema.workflowProfileChanges).values(changeRecords);
      }

      // Build update payload from provided fields
      const updateData: Record<string, unknown> = {
        version: sql`${schema.workflowProfiles.version} + 1`,
        updatedAt: new Date(),
      };

      for (const [field] of Object.entries(fieldMap)) {
        if (input[field as keyof typeof input] !== undefined) {
          updateData[field] = input[field as keyof typeof input];
        }
      }

      const [updated] = await db
        .update(schema.workflowProfiles)
        .set(updateData)
        .where(eq(schema.workflowProfiles.tenantId, tenantId))
        .returning();

      return updated;
    }),

  getHistory: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const items = await db
        .select()
        .from(schema.workflowProfileChanges)
        .where(eq(schema.workflowProfileChanges.tenantId, tenantId))
        .orderBy(desc(schema.workflowProfileChanges.changedAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.workflowProfileChanges)
        .where(eq(schema.workflowProfileChanges.tenantId, tenantId));

      return { items, total: total?.count ?? 0 };
    }),

  getDashboardConfig: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    const [profile] = await db
      .select({ dashboardConfig: schema.workflowProfiles.dashboardConfig })
      .from(schema.workflowProfiles)
      .where(eq(schema.workflowProfiles.tenantId, tenantId))
      .limit(1);

    return profile?.dashboardConfig ?? DEFAULT_DASHBOARD_CONFIG;
  }),
});
