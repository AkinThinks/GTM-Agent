import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, inArray } from 'drizzle-orm';

export const approvalsRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      status: z.enum(['pending', 'approved', 'denied', 'expired']).optional(),
      type: z.string().optional(),
      urgency: z.enum(['low', 'medium', 'high']).optional(),
    }))
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = [];

      if (input.status) {
        conditions.push(eq(schema.approvals.status, input.status));
      }
      if (input.type) {
        conditions.push(eq(schema.approvals.type, input.type));
      }
      if (input.urgency) {
        conditions.push(eq(schema.approvals.urgency, input.urgency));
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select()
        .from(schema.approvals)
        .where(where)
        .orderBy(desc(schema.approvals.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.approvals)
        .where(where);

      return { items, total: total?.count ?? 0 };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [item] = await db
        .select()
        .from(schema.approvals)
        .where(eq(schema.approvals.id, input.id))
        .limit(1);

      return item ?? null;
    }),

  approve: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      comment: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [updated] = await db
        .update(schema.approvals)
        .set({
          status: 'approved',
          respondedBy: ctx.userId,
          respondedAt: new Date(),
          comment: input.comment ?? null,
          updatedAt: new Date(),
        })
        .where(and(
          eq(schema.approvals.id, input.id),
          eq(schema.approvals.status, 'pending'),
        ))
        .returning();

      return updated ?? null;
    }),

  deny: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      comment: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [updated] = await db
        .update(schema.approvals)
        .set({
          status: 'denied',
          respondedBy: ctx.userId,
          respondedAt: new Date(),
          comment: input.comment,
          updatedAt: new Date(),
        })
        .where(and(
          eq(schema.approvals.id, input.id),
          eq(schema.approvals.status, 'pending'),
        ))
        .returning();

      return updated ?? null;
    }),

  batchApprove: protectedProcedure
    .input(z.object({
      ids: z.array(z.string().uuid()).min(1),
      comment: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const updated = await db
        .update(schema.approvals)
        .set({
          status: 'approved',
          respondedBy: ctx.userId,
          respondedAt: new Date(),
          comment: input.comment ?? null,
          updatedAt: new Date(),
        })
        .where(and(
          inArray(schema.approvals.id, input.ids),
          eq(schema.approvals.status, 'pending'),
        ))
        .returning();

      return { count: updated.length };
    }),

  batchDeny: protectedProcedure
    .input(z.object({
      ids: z.array(z.string().uuid()).min(1),
      comment: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const updated = await db
        .update(schema.approvals)
        .set({
          status: 'denied',
          respondedBy: ctx.userId,
          respondedAt: new Date(),
          comment: input.comment,
          updatedAt: new Date(),
        })
        .where(and(
          inArray(schema.approvals.id, input.ids),
          eq(schema.approvals.status, 'pending'),
        ))
        .returning();

      return { count: updated.length };
    }),

  pendingCount: protectedProcedure.query(async () => {
    const db = getDb();
    const [result] = await db
      .select({ count: count() })
      .from(schema.approvals)
      .where(eq(schema.approvals.status, 'pending'));

    return result?.count ?? 0;
  }),
});
