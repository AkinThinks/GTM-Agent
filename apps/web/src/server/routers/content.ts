import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count } from 'drizzle-orm';

export const contentRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      contentType: z.string().optional(),
      status: z.string().optional(),
      platform: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [eq(schema.contentPieces.tenantId, tenantId)];

      if (input.contentType) {
        conditions.push(eq(schema.contentPieces.contentType, input.contentType));
      }
      if (input.status) {
        conditions.push(eq(schema.contentPieces.status, input.status));
      }
      if (input.platform) {
        conditions.push(eq(schema.contentPieces.platform, input.platform));
      }

      const where = and(...conditions);

      const items = await db
        .select()
        .from(schema.contentPieces)
        .where(where)
        .orderBy(desc(schema.contentPieces.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.contentPieces)
        .where(where);

      return { items, total: total?.count ?? 0 };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [item] = await db
        .select()
        .from(schema.contentPieces)
        .where(and(
          eq(schema.contentPieces.id, input.id),
          eq(schema.contentPieces.tenantId, tenantId),
        ))
        .limit(1);

      return item ?? null;
    }),

  create: protectedProcedure
    .input(z.object({
      contentType: z.string().min(1),
      title: z.string().min(1),
      body: z.string(),
      platform: z.string().optional(),
      targetAudience: z.string().optional(),
      status: z.string().optional(),
      createdWithTool: z.string().optional(),
      relatedTaskId: z.string().uuid().optional(),
      relatedCampaignId: z.string().uuid().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [item] = await db
        .insert(schema.contentPieces)
        .values({
          tenantId,
          contentType: input.contentType,
          title: input.title,
          body: input.body,
          platform: input.platform,
          targetAudience: input.targetAudience,
          status: input.status ?? 'draft',
          createdWithTool: input.createdWithTool,
          relatedTaskId: input.relatedTaskId,
          relatedCampaignId: input.relatedCampaignId,
        })
        .returning();

      return item;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.string().optional(),
      body: z.string().optional(),
      publishedUrl: z.string().optional(),
      publishedAt: z.string().datetime().optional(),
      performanceMetrics: z.record(z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.status) updates.status = input.status;
      if (input.body !== undefined) updates.body = input.body;
      if (input.publishedUrl) updates.publishedUrl = input.publishedUrl;
      if (input.publishedAt) updates.publishedAt = new Date(input.publishedAt);
      if (input.performanceMetrics) updates.performanceMetrics = input.performanceMetrics;

      const [updated] = await db
        .update(schema.contentPieces)
        .set(updates)
        .where(and(
          eq(schema.contentPieces.id, input.id),
          eq(schema.contentPieces.tenantId, tenantId),
        ))
        .returning();

      return updated ?? null;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [deleted] = await db
        .delete(schema.contentPieces)
        .where(and(
          eq(schema.contentPieces.id, input.id),
          eq(schema.contentPieces.tenantId, tenantId),
        ))
        .returning();

      return deleted ?? null;
    }),
});
