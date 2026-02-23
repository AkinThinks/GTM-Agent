import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, isNull, count } from 'drizzle-orm';

export const signalsRouter = router({
  listRecent: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const db = getDb();
      const items = await db
        .select()
        .from(schema.signals)
        .orderBy(desc(schema.signals.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db.select({ count: count() }).from(schema.signals);

      return { items, total: total?.count ?? 0 };
    }),

  markRead: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const [updated] = await db
        .update(schema.signals)
        .set({ readAt: new Date() })
        .where(eq(schema.signals.id, input.id))
        .returning();

      return updated ?? null;
    }),

  getUnreadCount: protectedProcedure.query(async () => {
    const db = getDb();
    const [result] = await db
      .select({ count: count() })
      .from(schema.signals)
      .where(isNull(schema.signals.readAt));

    return result?.count ?? 0;
  }),
});
