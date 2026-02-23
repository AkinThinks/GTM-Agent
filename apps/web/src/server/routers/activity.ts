import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, sql } from 'drizzle-orm';

export const activityRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(30),
      offset: z.number().min(0).default(0),
      activityType: z.string().optional(),
      channel: z.string().optional(),
      contactId: z.string().uuid().optional(),
      campaignId: z.string().uuid().optional(),
      taskId: z.string().uuid().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const conditions = [eq(schema.activityLog.tenantId, ctx.orgId!)];
      if (input.activityType) conditions.push(eq(schema.activityLog.activityType, input.activityType));
      if (input.channel) conditions.push(eq(schema.activityLog.channel, input.channel));
      if (input.contactId) conditions.push(eq(schema.activityLog.relatedContactId, input.contactId));
      if (input.campaignId) conditions.push(eq(schema.activityLog.relatedCampaignId, input.campaignId));
      if (input.taskId) conditions.push(eq(schema.activityLog.relatedTaskId, input.taskId));

      const activities = await db
        .select()
        .from(schema.activityLog)
        .where(and(...conditions))
        .orderBy(desc(schema.activityLog.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db.select({ count: count() }).from(schema.activityLog).where(and(...conditions));

      return { activities, total: total?.count ?? 0 };
    }),

  create: protectedProcedure
    .input(z.object({
      activityType: z.string().min(1),
      description: z.string().min(1),
      channel: z.string().optional(),
      relatedTaskId: z.string().uuid().optional(),
      relatedContactId: z.string().uuid().optional(),
      relatedCampaignId: z.string().uuid().optional(),
      metadata: z.record(z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [activity] = await db
        .insert(schema.activityLog)
        .values({ ...input, tenantId: ctx.orgId!, metadata: input.metadata ?? null })
        .returning();
      return activity;
    }),

  getRecentByContact: protectedProcedure
    .input(z.object({ contactId: z.string().uuid(), limit: z.number().default(20) }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      return db
        .select()
        .from(schema.activityLog)
        .where(and(
          eq(schema.activityLog.tenantId, ctx.orgId!),
          eq(schema.activityLog.relatedContactId, input.contactId),
        ))
        .orderBy(desc(schema.activityLog.createdAt))
        .limit(input.limit);
    }),

  getStats: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0]!;
    const [todayCount] = await db
      .select({ count: count() })
      .from(schema.activityLog)
      .where(and(
        eq(schema.activityLog.tenantId, ctx.orgId!),
        sql`DATE(${schema.activityLog.createdAt}) = ${today}`,
      ));
    const [totalCount] = await db
      .select({ count: count() })
      .from(schema.activityLog)
      .where(eq(schema.activityLog.tenantId, ctx.orgId!));
    return {
      today: todayCount?.count ?? 0,
      total: totalCount?.count ?? 0,
    };
  }),
});
