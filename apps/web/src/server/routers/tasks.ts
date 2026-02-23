import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, sql } from 'drizzle-orm';

export const tasksRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      status: z.string().optional(),
      type: z.string().optional(),
      priority: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const conditions = [eq(schema.tasks.tenantId, ctx.orgId!)];
      if (input.status) conditions.push(eq(schema.tasks.status, input.status));
      if (input.type) conditions.push(eq(schema.tasks.type, input.type));
      if (input.priority) conditions.push(eq(schema.tasks.priority, input.priority));

      const tasks = await db
        .select()
        .from(schema.tasks)
        .where(and(...conditions))
        .orderBy(desc(schema.tasks.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.tasks)
        .where(and(...conditions));

      return { tasks, total: total?.count ?? 0 };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const [task] = await db
        .select()
        .from(schema.tasks)
        .where(and(eq(schema.tasks.id, input.id), eq(schema.tasks.tenantId, ctx.orgId!)))
        .limit(1);

      if (!task) return null;

      const updates = await db
        .select()
        .from(schema.taskUpdates)
        .where(eq(schema.taskUpdates.taskId, input.id))
        .orderBy(desc(schema.taskUpdates.createdAt));

      return { ...task, updates };
    }),

  create: protectedProcedure
    .input(z.object({
      title: z.string().min(1).max(500),
      description: z.string().default(''),
      type: z.string().default('other'),
      priority: z.string().default('normal'),
      source: z.string().default('user_request'),
      relatedContactId: z.string().uuid().optional(),
      relatedCampaignId: z.string().uuid().optional(),
      requiresApproval: z.boolean().default(false),
      estimatedDurationMinutes: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [task] = await db
        .insert(schema.tasks)
        .values({ ...input, tenantId: ctx.orgId! })
        .returning();
      return task;
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.string().optional(),
      result: z.record(z.unknown()).optional(),
      resultSummary: z.string().optional(),
      priority: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const { id, ...updates } = input;
      const setData: Record<string, unknown> = { ...updates, updatedAt: new Date() };
      if (updates.status === 'in_progress' && !updates.result) {
        setData.startedAt = new Date();
      }
      if (updates.status === 'completed') {
        setData.completedAt = new Date();
      }
      const [task] = await db
        .update(schema.tasks)
        .set(setData)
        .where(and(eq(schema.tasks.id, id), eq(schema.tasks.tenantId, ctx.orgId!)))
        .returning();
      return task;
    }),

  approve: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [task] = await db
        .update(schema.tasks)
        .set({
          status: 'in_progress',
          approvedAt: new Date(),
          approvedBy: ctx.orgId!,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.tasks.id, input.id), eq(schema.tasks.tenantId, ctx.orgId!)))
        .returning();
      return task;
    }),

  getUpdates: protectedProcedure
    .input(z.object({ taskId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      return db
        .select()
        .from(schema.taskUpdates)
        .where(and(
          eq(schema.taskUpdates.taskId, input.taskId),
          eq(schema.taskUpdates.tenantId, ctx.orgId!),
        ))
        .orderBy(desc(schema.taskUpdates.createdAt));
    }),

  addUpdate: protectedProcedure
    .input(z.object({
      taskId: z.string().uuid(),
      updateText: z.string().min(1),
      progressPct: z.number().min(0).max(100).default(0),
      artifacts: z.array(z.record(z.unknown())).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [update] = await db
        .insert(schema.taskUpdates)
        .values({
          taskId: input.taskId,
          tenantId: ctx.orgId!,
          updateText: input.updateText,
          progressPct: input.progressPct,
          artifacts: input.artifacts ?? null,
        })
        .returning();
      return update;
    }),

  stats: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const [total] = await db.select({ count: count() }).from(schema.tasks).where(eq(schema.tasks.tenantId, ctx.orgId!));
    const [active] = await db.select({ count: count() }).from(schema.tasks).where(and(eq(schema.tasks.tenantId, ctx.orgId!), eq(schema.tasks.status, 'in_progress')));
    const [queued] = await db.select({ count: count() }).from(schema.tasks).where(and(eq(schema.tasks.tenantId, ctx.orgId!), eq(schema.tasks.status, 'queued')));
    const [waitingApproval] = await db.select({ count: count() }).from(schema.tasks).where(and(eq(schema.tasks.tenantId, ctx.orgId!), eq(schema.tasks.status, 'waiting_approval')));
    return {
      total: total?.count ?? 0,
      active: active?.count ?? 0,
      queued: queued?.count ?? 0,
      waitingApproval: waitingApproval?.count ?? 0,
    };
  }),
});
