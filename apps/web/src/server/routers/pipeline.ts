import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq, isNull, count, desc, sql } from 'drizzle-orm';

export const pipelineRouter = router({
  getStageCounts: protectedProcedure.query(async () => {
    const db = getDb();

    // Count contacts currently in each stage (no exitedAt = still active in stage)
    const rows = await db
      .select({
        stage: schema.pipelineStages.stage,
        count: count(),
      })
      .from(schema.pipelineStages)
      .where(isNull(schema.pipelineStages.exitedAt))
      .groupBy(schema.pipelineStages.stage);

    const counts: Record<string, number> = {
      prospect: 0,
      engaged: 0,
      replied: 0,
      meeting: 0,
      deal: 0,
    };

    for (const row of rows) {
      counts[row.stage] = row.count;
    }

    return counts;
  }),

  getStageContacts: protectedProcedure
    .input(z.object({
      stage: z.enum(['prospect', 'engaged', 'replied', 'meeting', 'deal']),
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const db = getDb();

      const items = await db
        .select({
          pipelineId: schema.pipelineStages.id,
          contactId: schema.pipelineStages.contactId,
          enteredAt: schema.pipelineStages.enteredAt,
          metadata: schema.pipelineStages.metadata,
          firstName: schema.contacts.firstName,
          lastName: schema.contacts.lastName,
          email: schema.contacts.email,
          company: schema.contacts.company,
          title: schema.contacts.title,
        })
        .from(schema.pipelineStages)
        .innerJoin(schema.contacts, eq(schema.pipelineStages.contactId, schema.contacts.id))
        .where(eq(schema.pipelineStages.stage, input.stage))
        .orderBy(desc(schema.pipelineStages.enteredAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.pipelineStages)
        .where(eq(schema.pipelineStages.stage, input.stage));

      return { items, total: total?.count ?? 0 };
    }),
});
