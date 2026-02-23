import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, count } from 'drizzle-orm';

export const campaignsRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      status: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = getDb();

      let query = db.select().from(schema.campaigns).$dynamic();

      if (input.status) {
        query = query.where(eq(schema.campaigns.status, input.status));
      }

      const items = await query
        .orderBy(desc(schema.campaigns.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db.select({ count: count() }).from(schema.campaigns);

      return { items, total: total?.count ?? 0 };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [campaign] = await db
        .select()
        .from(schema.campaigns)
        .where(eq(schema.campaigns.id, input.id))
        .limit(1);

      if (!campaign) return null;

      const steps = await db
        .select()
        .from(schema.campaignSteps)
        .where(eq(schema.campaignSteps.campaignId, input.id))
        .orderBy(schema.campaignSteps.order);

      return { ...campaign, steps };
    }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      type: z.enum(['outbound_email', 'inbound_processing', 'nurture', 're_engagement']),
      config: z.record(z.unknown()).default({}),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [campaign] = await db
        .insert(schema.campaigns)
        .values({
          tenantId: ctx.orgId!,
          name: input.name,
          type: input.type,
          config: input.config,
        })
        .returning();

      return campaign;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      name: z.string().optional(),
      status: z.string().optional(),
      config: z.record(z.unknown()).optional(),
    }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.name) updates.name = input.name;
      if (input.status) updates.status = input.status;
      if (input.config) updates.config = input.config;

      const [updated] = await db
        .update(schema.campaigns)
        .set(updates)
        .where(eq(schema.campaigns.id, input.id))
        .returning();

      return updated ?? null;
    }),

  activeWithMetrics: protectedProcedure.query(async () => {
    const db = getDb();
    const items = await db
      .select()
      .from(schema.campaigns)
      .where(eq(schema.campaigns.status, 'active'))
      .orderBy(desc(schema.campaigns.updatedAt))
      .limit(3);

    return items;
  }),
});
