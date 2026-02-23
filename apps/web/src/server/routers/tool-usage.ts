import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, sql, isNull } from 'drizzle-orm';

export const toolUsageRouter = router({
  getDailyUsage: protectedProcedure
    .input(z.object({
      date: z.string().optional(),
    }).optional())
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;
      const date = input?.date ?? new Date().toISOString().split('T')[0];

      const records = await db
        .select()
        .from(schema.toolUsageRecords)
        .where(and(
          eq(schema.toolUsageRecords.tenantId, tenantId),
          eq(schema.toolUsageRecords.period, date),
        ))
        .orderBy(desc(schema.toolUsageRecords.reportedAt));

      return records;
    }),

  getThresholds: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    const thresholds = await db
      .select()
      .from(schema.toolUsageThresholds)
      .where(eq(schema.toolUsageThresholds.tenantId, tenantId))
      .orderBy(schema.toolUsageThresholds.toolName);

    return thresholds;
  }),

  updateThreshold: protectedProcedure
    .input(z.object({
      toolName: z.string().min(1),
      actionType: z.string().min(1),
      maxDaily: z.number().int().min(0),
      maxWeekly: z.number().int().min(0),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Check if threshold exists for this tool+action
      const [existing] = await db
        .select({ id: schema.toolUsageThresholds.id })
        .from(schema.toolUsageThresholds)
        .where(and(
          eq(schema.toolUsageThresholds.tenantId, tenantId),
          eq(schema.toolUsageThresholds.toolName, input.toolName),
          eq(schema.toolUsageThresholds.actionType, input.actionType),
        ))
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(schema.toolUsageThresholds)
          .set({
            maxDaily: input.maxDaily,
            maxWeekly: input.maxWeekly,
            updatedAt: new Date(),
          })
          .where(eq(schema.toolUsageThresholds.id, existing.id))
          .returning();

        return updated;
      }

      const [created] = await db
        .insert(schema.toolUsageThresholds)
        .values({
          tenantId,
          toolName: input.toolName,
          actionType: input.actionType,
          maxDaily: input.maxDaily,
          maxWeekly: input.maxWeekly,
        })
        .returning();

      return created;
    }),

  getAlerts: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    const alerts = await db
      .select()
      .from(schema.toolUsageAlerts)
      .where(and(
        eq(schema.toolUsageAlerts.tenantId, tenantId),
        isNull(schema.toolUsageAlerts.dismissedAt),
      ))
      .orderBy(desc(schema.toolUsageAlerts.createdAt));

    return alerts;
  }),

  dismissAlert: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [updated] = await db
        .update(schema.toolUsageAlerts)
        .set({ dismissedAt: new Date() })
        .where(and(
          eq(schema.toolUsageAlerts.id, input.id),
          eq(schema.toolUsageAlerts.tenantId, tenantId),
        ))
        .returning();

      return updated ?? null;
    }),
});
