import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count } from 'drizzle-orm';

export const filesRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      fileType: z.string().optional(),
      createdBy: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [eq(schema.files.tenantId, tenantId)];

      if (input.fileType) {
        conditions.push(eq(schema.files.fileType, input.fileType));
      }
      if (input.createdBy) {
        conditions.push(eq(schema.files.createdBy, input.createdBy));
      }

      const where = and(...conditions);

      const items = await db
        .select()
        .from(schema.files)
        .where(where)
        .orderBy(desc(schema.files.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.files)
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
        .from(schema.files)
        .where(and(
          eq(schema.files.id, input.id),
          eq(schema.files.tenantId, tenantId),
        ))
        .limit(1);

      return item ?? null;
    }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      fileType: z.string().min(1),
      storagePath: z.string().min(1),
      fileSizeBytes: z.number().int().optional(),
      createdBy: z.string().optional(),
      relatedTaskId: z.string().uuid().optional(),
      relatedContactId: z.string().uuid().optional(),
      relatedCampaignId: z.string().uuid().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [item] = await db
        .insert(schema.files)
        .values({
          tenantId,
          name: input.name,
          fileType: input.fileType,
          storagePath: input.storagePath,
          fileSizeBytes: input.fileSizeBytes ?? 0,
          createdBy: input.createdBy ?? 'agent',
          relatedTaskId: input.relatedTaskId,
          relatedContactId: input.relatedContactId,
          relatedCampaignId: input.relatedCampaignId,
        })
        .returning();

      return item;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [deleted] = await db
        .delete(schema.files)
        .where(and(
          eq(schema.files.id, input.id),
          eq(schema.files.tenantId, tenantId),
        ))
        .returning();

      return deleted ?? null;
    }),

  getDownloadUrl: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [item] = await db
        .select({ storagePath: schema.files.storagePath })
        .from(schema.files)
        .where(and(
          eq(schema.files.id, input.id),
          eq(schema.files.tenantId, tenantId),
        ))
        .limit(1);

      if (!item) {
        return null;
      }

      return { downloadUrl: item.storagePath };
    }),
});
