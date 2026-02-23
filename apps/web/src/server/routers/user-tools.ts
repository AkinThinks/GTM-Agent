import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and } from 'drizzle-orm';

export const userToolsRouter = router({
  list: protectedProcedure
    .input(z.object({
      toolCategory: z.string().optional(),
      accessStatus: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [eq(schema.userTools.tenantId, tenantId)];

      if (input.toolCategory) {
        conditions.push(eq(schema.userTools.toolCategory, input.toolCategory));
      }

      if (input.accessStatus) {
        conditions.push(eq(schema.userTools.accessStatus, input.accessStatus));
      }

      const tools = await db
        .select()
        .from(schema.userTools)
        .where(and(...conditions))
        .orderBy(desc(schema.userTools.createdAt));

      return tools;
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [tool] = await db
        .select()
        .from(schema.userTools)
        .where(and(
          eq(schema.userTools.id, input.id),
          eq(schema.userTools.tenantId, tenantId),
        ))
        .limit(1);

      return tool ?? null;
    }),

  create: protectedProcedure
    .input(z.object({
      toolName: z.string().min(1),
      toolUrl: z.string().optional(),
      toolCategory: z.string().min(1),
      accessStatus: z.string().optional(),
      usageFrequency: z.string().optional(),
      addedBy: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [tool] = await db
        .insert(schema.userTools)
        .values({
          tenantId,
          toolName: input.toolName,
          toolUrl: input.toolUrl ?? null,
          toolCategory: input.toolCategory,
          accessStatus: input.accessStatus ?? 'active',
          usageFrequency: input.usageFrequency ?? null,
          addedBy: input.addedBy ?? null,
          notes: input.notes ?? null,
        })
        .returning();

      return tool;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      toolUrl: z.string().optional(),
      accessStatus: z.string().optional(),
      agentProficiency: z.string().optional(),
      usageFrequency: z.string().optional(),
      notes: z.string().optional(),
      lastUsedAt: z.string().datetime().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const updates: Record<string, unknown> = {
        updatedAt: new Date(),
      };

      if (input.toolUrl !== undefined) updates.toolUrl = input.toolUrl;
      if (input.accessStatus !== undefined) updates.accessStatus = input.accessStatus;
      if (input.agentProficiency !== undefined) updates.agentProficiency = input.agentProficiency;
      if (input.usageFrequency !== undefined) updates.usageFrequency = input.usageFrequency;
      if (input.notes !== undefined) updates.notes = input.notes;
      if (input.lastUsedAt !== undefined) updates.lastUsedAt = new Date(input.lastUsedAt);

      const [updated] = await db
        .update(schema.userTools)
        .set(updates)
        .where(and(
          eq(schema.userTools.id, input.id),
          eq(schema.userTools.tenantId, tenantId),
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
        .delete(schema.userTools)
        .where(and(
          eq(schema.userTools.id, input.id),
          eq(schema.userTools.tenantId, tenantId),
        ))
        .returning();

      return deleted ?? null;
    }),

  getByCategory: protectedProcedure
    .query(async ({ ctx }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const tools = await db
        .select()
        .from(schema.userTools)
        .where(eq(schema.userTools.tenantId, tenantId))
        .orderBy(desc(schema.userTools.createdAt));

      const grouped: Record<string, typeof tools> = {};
      for (const tool of tools) {
        const category = tool.toolCategory;
        if (!grouped[category]) {
          grouped[category] = [];
        }
        grouped[category].push(tool);
      }

      return grouped;
    }),
});
