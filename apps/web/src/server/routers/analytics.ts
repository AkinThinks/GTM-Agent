import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { sql, eq, gte, lte, count, sum } from 'drizzle-orm';

export const analyticsRouter = router({
  usage: protectedProcedure
    .input(z.object({
      startDate: z.string().optional(),
      endDate: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = getDb();

      const start = input.startDate ? new Date(input.startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const end = input.endDate ? new Date(input.endDate) : new Date();

      const [runStats] = await db
        .select({
          totalRuns: count(),
          totalTokens: sum(schema.agentRuns.totalTokens),
          promptTokens: sum(schema.agentRuns.promptTokens),
          completionTokens: sum(schema.agentRuns.completionTokens),
          totalCostCents: sum(schema.agentRuns.estimatedCostCents),
        })
        .from(schema.agentRuns)
        .where(
          sql`${schema.agentRuns.createdAt} >= ${start} AND ${schema.agentRuns.createdAt} <= ${end}`,
        );

      const [contactCount] = await db.select({ count: count() }).from(schema.contacts);
      const [integrationCount] = await db
        .select({ count: count() })
        .from(schema.integrations)
        .where(eq(schema.integrations.status, 'connected'));

      return {
        period: { start: start.toISOString(), end: end.toISOString() },
        runs: {
          total: runStats?.totalRuns ?? 0,
          totalTokens: Number(runStats?.totalTokens ?? 0),
          promptTokens: Number(runStats?.promptTokens ?? 0),
          completionTokens: Number(runStats?.completionTokens ?? 0),
          totalCostCents: Number(runStats?.totalCostCents ?? 0),
        },
        contacts: contactCount?.count ?? 0,
        connectedIntegrations: integrationCount?.count ?? 0,
      };
    }),

  dailyRuns: protectedProcedure
    .input(z.object({ days: z.number().min(1).max(90).default(30) }))
    .query(async ({ input }) => {
      const db = getDb();
      const since = new Date();
      since.setDate(since.getDate() - input.days);

      const rows = await db
        .select({
          date: sql<string>`DATE(${schema.agentRuns.createdAt})`,
          count: count(),
          status: schema.agentRuns.status,
        })
        .from(schema.agentRuns)
        .where(gte(schema.agentRuns.createdAt, since))
        .groupBy(sql`DATE(${schema.agentRuns.createdAt})`, schema.agentRuns.status)
        .orderBy(sql`DATE(${schema.agentRuns.createdAt})`);

      return rows;
    }),

  topTools: protectedProcedure.query(async () => {
    const db = getDb();

    const rows = await db
      .select({
        toolId: schema.agentRunSteps.toolId,
        action: schema.agentRunSteps.action,
        count: count(),
      })
      .from(schema.agentRunSteps)
      .groupBy(schema.agentRunSteps.toolId, schema.agentRunSteps.action)
      .orderBy(sql`count(*) DESC`)
      .limit(10);

    return rows;
  }),
});
