import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, count } from 'drizzle-orm';

export const agentRunsRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const db = getDb();
      const runs = await db
        .select()
        .from(schema.agentRuns)
        .orderBy(desc(schema.agentRuns.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db.select({ count: count() }).from(schema.agentRuns);

      return {
        runs,
        total: total?.count ?? 0,
      };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [run] = await db
        .select()
        .from(schema.agentRuns)
        .where(eq(schema.agentRuns.id, input.id))
        .limit(1);

      if (!run) {
        return null;
      }

      const steps = await db
        .select()
        .from(schema.agentRunSteps)
        .where(eq(schema.agentRunSteps.runId, input.id))
        .orderBy(schema.agentRunSteps.stepIndex);

      return { ...run, steps };
    }),

  stats: protectedProcedure.query(async () => {
    const db = getDb();

    const [totalRuns] = await db.select({ count: count() }).from(schema.agentRuns);
    const [completedRuns] = await db
      .select({ count: count() })
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.status, 'completed'));
    const [failedRuns] = await db
      .select({ count: count() })
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.status, 'failed'));

    return {
      total: totalRuns?.count ?? 0,
      completed: completedRuns?.count ?? 0,
      failed: failedRuns?.count ?? 0,
    };
  }),
});
