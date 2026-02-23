import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq } from 'drizzle-orm';

export const integrationsRouter = router({
  list: protectedProcedure.query(async () => {
    const db = getDb();
    const integrations = await db
      .select({
        id: schema.integrations.id,
        providerId: schema.integrations.providerId,
        status: schema.integrations.status,
        createdAt: schema.integrations.createdAt,
        updatedAt: schema.integrations.updatedAt,
      })
      .from(schema.integrations);

    return integrations;
  }),

  updateStatus: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.enum(['connected', 'disconnected', 'error']),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const [updated] = await db
        .update(schema.integrations)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(schema.integrations.id, input.id))
        .returning();

      return updated;
    }),
});
