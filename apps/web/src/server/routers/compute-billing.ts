import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, sql } from 'drizzle-orm';

export const computeBillingRouter = router({
  getComputeUsage: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;
    const today = new Date().toISOString().split('T')[0];

    const [usage] = await db
      .select()
      .from(schema.dailyComputeUsage)
      .where(and(
        eq(schema.dailyComputeUsage.tenantId, tenantId),
        eq(schema.dailyComputeUsage.date, today),
      ))
      .limit(1);

    return usage ?? {
      totalMinutes: 0,
      limitMinutes: 0,
      sessionsCount: 0,
      peakConcurrent: 0,
      overageMinutes: 0,
    };
  }),

  getComputeHistory: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const items = await db
        .select()
        .from(schema.dailyComputeUsage)
        .where(eq(schema.dailyComputeUsage.tenantId, tenantId))
        .orderBy(desc(schema.dailyComputeUsage.date))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.dailyComputeUsage)
        .where(eq(schema.dailyComputeUsage.tenantId, tenantId));

      return { items, total: total?.count ?? 0 };
    }),

  getActiveSessions: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    const sessions = await db
      .select()
      .from(schema.computeSessions)
      .where(and(
        eq(schema.computeSessions.tenantId, tenantId),
        eq(schema.computeSessions.status, 'active'),
      ))
      .orderBy(desc(schema.computeSessions.startedAt));

    return sessions;
  }),

  startSession: protectedProcedure
    .input(z.object({
      sessionType: z.string().min(1),
      openclawSessionId: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [session] = await db
        .insert(schema.computeSessions)
        .values({
          tenantId,
          sessionType: input.sessionType,
          openclawSessionId: input.openclawSessionId,
          status: 'active',
        })
        .returning();

      return session;
    }),

  endSession: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Fetch the session to calculate active minutes
      const [session] = await db
        .select()
        .from(schema.computeSessions)
        .where(and(
          eq(schema.computeSessions.id, input.id),
          eq(schema.computeSessions.tenantId, tenantId),
        ))
        .limit(1);

      if (!session) {
        return null;
      }

      const endedAt = new Date();
      const activeMinutes = Math.round(
        (endedAt.getTime() - session.startedAt.getTime()) / 60000,
      );

      const [updated] = await db
        .update(schema.computeSessions)
        .set({
          endedAt,
          activeMinutes,
          status: 'completed',
          updatedAt: new Date(),
        })
        .where(eq(schema.computeSessions.id, input.id))
        .returning();

      return updated;
    }),

  getDailyUsageSummary: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;
    const today = new Date().toISOString().split('T')[0];

    const [usage] = await db
      .select()
      .from(schema.dailyComputeUsage)
      .where(and(
        eq(schema.dailyComputeUsage.tenantId, tenantId),
        eq(schema.dailyComputeUsage.date, today),
      ))
      .limit(1);

    const totalMinutes = usage?.totalMinutes ?? 0;
    const limitMinutes = usage?.limitMinutes ?? 0;
    const overageMinutes = usage?.overageMinutes ?? 0;
    const sessionsCount = usage?.sessionsCount ?? 0;
    const peakConcurrent = usage?.peakConcurrent ?? 0;

    return {
      date: today,
      totalMinutes,
      limitMinutes,
      overageMinutes,
      sessionsCount,
      peakConcurrent,
      usagePercent: limitMinutes > 0 ? Math.round((totalMinutes / limitMinutes) * 100) : 0,
      isOverLimit: totalMinutes > limitMinutes,
    };
  }),
});
