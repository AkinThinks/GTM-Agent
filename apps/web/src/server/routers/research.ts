import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count } from 'drizzle-orm';

export const researchRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      reportType: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [eq(schema.researchReports.tenantId, tenantId)];

      if (input.reportType) {
        conditions.push(eq(schema.researchReports.reportType, input.reportType));
      }

      const where = and(...conditions);

      const items = await db
        .select()
        .from(schema.researchReports)
        .where(where)
        .orderBy(desc(schema.researchReports.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.researchReports)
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
        .from(schema.researchReports)
        .where(and(
          eq(schema.researchReports.id, input.id),
          eq(schema.researchReports.tenantId, tenantId),
        ))
        .limit(1);

      return item ?? null;
    }),

  create: protectedProcedure
    .input(z.object({
      reportType: z.string().min(1),
      title: z.string().min(1),
      summary: z.string(),
      fullReport: z.record(z.unknown()).optional(),
      sources: z.array(z.unknown()).optional(),
      relatedTaskId: z.string().uuid().optional(),
      relatedContactId: z.string().uuid().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [item] = await db
        .insert(schema.researchReports)
        .values({
          tenantId,
          reportType: input.reportType,
          title: input.title,
          summary: input.summary,
          fullReport: input.fullReport,
          sources: input.sources,
          relatedTaskId: input.relatedTaskId,
          relatedContactId: input.relatedContactId,
        })
        .returning();

      return item;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      title: z.string().optional(),
      summary: z.string().optional(),
      fullReport: z.record(z.unknown()).optional(),
      sources: z.array(z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.title) updates.title = input.title;
      if (input.summary !== undefined) updates.summary = input.summary;
      if (input.fullReport) updates.fullReport = input.fullReport;
      if (input.sources) updates.sources = input.sources;

      const [updated] = await db
        .update(schema.researchReports)
        .set(updates)
        .where(and(
          eq(schema.researchReports.id, input.id),
          eq(schema.researchReports.tenantId, tenantId),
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
        .delete(schema.researchReports)
        .where(and(
          eq(schema.researchReports.id, input.id),
          eq(schema.researchReports.tenantId, tenantId),
        ))
        .returning();

      return deleted ?? null;
    }),
});
