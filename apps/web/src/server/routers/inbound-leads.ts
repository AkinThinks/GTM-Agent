import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, sql, avg } from 'drizzle-orm';

export const inboundLeadsRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      qualificationTier: z.string().optional(),
      source: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [eq(schema.inboundLeads.tenantId, tenantId)];

      if (input.qualificationTier) {
        conditions.push(eq(schema.inboundLeads.qualificationTier, input.qualificationTier));
      }
      if (input.source) {
        conditions.push(eq(schema.inboundLeads.source, input.source));
      }

      const where = and(...conditions);

      const leads = await db
        .select()
        .from(schema.inboundLeads)
        .where(where)
        .orderBy(desc(schema.inboundLeads.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.inboundLeads)
        .where(where);

      return { leads, total: total?.count ?? 0 };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [lead] = await db
        .select()
        .from(schema.inboundLeads)
        .where(and(
          eq(schema.inboundLeads.id, input.id),
          eq(schema.inboundLeads.tenantId, tenantId),
        ))
        .limit(1);

      if (!lead) {
        return null;
      }

      // Fetch visitor session if visitorId exists
      let visitorSession = null;
      if (lead.visitorId) {
        const [session] = await db
          .select()
          .from(schema.visitorSessions)
          .where(and(
            eq(schema.visitorSessions.tenantId, tenantId),
            eq(schema.visitorSessions.visitorId, lead.visitorId),
          ))
          .limit(1);

        visitorSession = session ?? null;
      }

      return { ...lead, visitorSession };
    }),

  updateQualification: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      qualificationTier: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [updated] = await db
        .update(schema.inboundLeads)
        .set({
          qualificationTier: input.qualificationTier,
          updatedAt: new Date(),
        })
        .where(and(
          eq(schema.inboundLeads.id, input.id),
          eq(schema.inboundLeads.tenantId, tenantId),
        ))
        .returning();

      return updated ?? null;
    }),

  respond: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      responseContent: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Fetch the lead to calculate response time from createdAt
      const [lead] = await db
        .select({ createdAt: schema.inboundLeads.createdAt })
        .from(schema.inboundLeads)
        .where(and(
          eq(schema.inboundLeads.id, input.id),
          eq(schema.inboundLeads.tenantId, tenantId),
        ))
        .limit(1);

      if (!lead) {
        return null;
      }

      const now = new Date();
      const responseTimeSeconds = Math.round(
        (now.getTime() - lead.createdAt.getTime()) / 1000,
      );

      const [updated] = await db
        .update(schema.inboundLeads)
        .set({
          responseContent: input.responseContent,
          responseTimeSeconds,
          updatedAt: now,
        })
        .where(and(
          eq(schema.inboundLeads.id, input.id),
          eq(schema.inboundLeads.tenantId, tenantId),
        ))
        .returning();

      return updated;
    }),

  getMetrics: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    // Total leads
    const [totalResult] = await db
      .select({ count: count() })
      .from(schema.inboundLeads)
      .where(eq(schema.inboundLeads.tenantId, tenantId));

    // Count by qualification tier
    const tierCounts = await db
      .select({
        tier: schema.inboundLeads.qualificationTier,
        count: count(),
      })
      .from(schema.inboundLeads)
      .where(eq(schema.inboundLeads.tenantId, tenantId))
      .groupBy(schema.inboundLeads.qualificationTier);

    // Average response time
    const [avgResponse] = await db
      .select({
        avgResponseTime: avg(schema.inboundLeads.responseTimeSeconds),
      })
      .from(schema.inboundLeads)
      .where(eq(schema.inboundLeads.tenantId, tenantId));

    // Count by source
    const sourceCounts = await db
      .select({
        source: schema.inboundLeads.source,
        count: count(),
      })
      .from(schema.inboundLeads)
      .where(eq(schema.inboundLeads.tenantId, tenantId))
      .groupBy(schema.inboundLeads.source);

    return {
      totalLeads: totalResult?.count ?? 0,
      byTier: tierCounts.reduce<Record<string, number>>((acc, row) => {
        acc[row.tier] = row.count;
        return acc;
      }, {}),
      avgResponseTimeSeconds: avgResponse?.avgResponseTime
        ? Number(avgResponse.avgResponseTime)
        : null,
      bySource: sourceCounts.reduce<Record<string, number>>((acc, row) => {
        acc[row.source] = row.count;
        return acc;
      }, {}),
    };
  }),

  getVisitorSessions: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const sessions = await db
        .select()
        .from(schema.visitorSessions)
        .where(eq(schema.visitorSessions.tenantId, tenantId))
        .orderBy(desc(schema.visitorSessions.lastSeen))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.visitorSessions)
        .where(eq(schema.visitorSessions.tenantId, tenantId));

      return { sessions, total: total?.count ?? 0 };
    }),
});
