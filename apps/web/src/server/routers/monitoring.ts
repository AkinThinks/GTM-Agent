import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count } from 'drizzle-orm';

export const monitoringRouter = router({
  listWatches: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      status: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [eq(schema.monitoringWatches.tenantId, tenantId)];

      if (input.status) {
        conditions.push(eq(schema.monitoringWatches.status, input.status));
      }

      const where = and(...conditions);

      const watches = await db
        .select()
        .from(schema.monitoringWatches)
        .where(where)
        .orderBy(desc(schema.monitoringWatches.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.monitoringWatches)
        .where(where);

      return { watches, total: total?.count ?? 0 };
    }),

  createWatch: protectedProcedure
    .input(z.object({
      watchType: z.string().min(1),
      targetUrl: z.string().optional(),
      targetDescription: z.string().min(1),
      checkFrequency: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [watch] = await db
        .insert(schema.monitoringWatches)
        .values({
          tenantId,
          watchType: input.watchType,
          targetUrl: input.targetUrl,
          targetDescription: input.targetDescription,
          checkFrequency: input.checkFrequency,
        })
        .returning();

      return watch;
    }),

  updateWatch: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.string().optional(),
      checkFrequency: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.status) updates.status = input.status;
      if (input.checkFrequency) updates.checkFrequency = input.checkFrequency;

      const [updated] = await db
        .update(schema.monitoringWatches)
        .set(updates)
        .where(and(
          eq(schema.monitoringWatches.id, input.id),
          eq(schema.monitoringWatches.tenantId, tenantId),
        ))
        .returning();

      return updated ?? null;
    }),

  deleteWatch: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [deleted] = await db
        .delete(schema.monitoringWatches)
        .where(and(
          eq(schema.monitoringWatches.id, input.id),
          eq(schema.monitoringWatches.tenantId, tenantId),
        ))
        .returning();

      return deleted ?? null;
    }),

  listAlerts: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      severity: z.string().optional(),
      acknowledged: z.boolean().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [eq(schema.monitoringAlerts.tenantId, tenantId)];

      if (input.severity) {
        conditions.push(eq(schema.monitoringAlerts.severity, input.severity));
      }
      if (input.acknowledged !== undefined) {
        conditions.push(eq(schema.monitoringAlerts.acknowledged, input.acknowledged));
      }

      const where = and(...conditions);

      const alerts = await db
        .select()
        .from(schema.monitoringAlerts)
        .where(where)
        .orderBy(desc(schema.monitoringAlerts.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.monitoringAlerts)
        .where(where);

      return { alerts, total: total?.count ?? 0 };
    }),

  acknowledgeAlert: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [updated] = await db
        .update(schema.monitoringAlerts)
        .set({
          acknowledged: true,
          acknowledgedAt: new Date(),
        })
        .where(and(
          eq(schema.monitoringAlerts.id, input.id),
          eq(schema.monitoringAlerts.tenantId, tenantId),
        ))
        .returning();

      return updated ?? null;
    }),

  getStats: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    const [activeWatches] = await db
      .select({ count: count() })
      .from(schema.monitoringWatches)
      .where(and(
        eq(schema.monitoringWatches.tenantId, tenantId),
        eq(schema.monitoringWatches.status, 'active'),
      ));

    const [unacknowledgedAlerts] = await db
      .select({ count: count() })
      .from(schema.monitoringAlerts)
      .where(and(
        eq(schema.monitoringAlerts.tenantId, tenantId),
        eq(schema.monitoringAlerts.acknowledged, false),
      ));

    return {
      activeWatches: activeWatches?.count ?? 0,
      unacknowledgedAlerts: unacknowledgedAlerts?.count ?? 0,
    };
  }),
});
