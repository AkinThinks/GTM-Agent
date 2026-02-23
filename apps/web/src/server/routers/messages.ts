import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count } from 'drizzle-orm';

export const messagesRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(30),
      offset: z.number().min(0).default(0),
      channel: z.string().optional(),
      direction: z.string().optional(),
      status: z.string().optional(),
      contactId: z.string().uuid().optional(),
      campaignId: z.string().uuid().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const conditions = [eq(schema.messages.tenantId, ctx.orgId!)];
      if (input.channel) conditions.push(eq(schema.messages.channel, input.channel));
      if (input.direction) conditions.push(eq(schema.messages.direction, input.direction));
      if (input.status) conditions.push(eq(schema.messages.status, input.status));
      if (input.contactId) conditions.push(eq(schema.messages.contactId, input.contactId));
      if (input.campaignId) conditions.push(eq(schema.messages.campaignId, input.campaignId));

      const msgs = await db
        .select()
        .from(schema.messages)
        .where(and(...conditions))
        .orderBy(desc(schema.messages.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db.select({ count: count() }).from(schema.messages).where(and(...conditions));

      return { messages: msgs, total: total?.count ?? 0 };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const [msg] = await db
        .select()
        .from(schema.messages)
        .where(and(eq(schema.messages.id, input.id), eq(schema.messages.tenantId, ctx.orgId!)))
        .limit(1);
      return msg ?? null;
    }),

  create: protectedProcedure
    .input(z.object({
      contactId: z.string().uuid().optional(),
      campaignId: z.string().uuid().optional(),
      channel: z.string().min(1),
      direction: z.string().min(1),
      content: z.string().min(1),
      subject: z.string().optional(),
      status: z.string().default('draft'),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [msg] = await db
        .insert(schema.messages)
        .values({ ...input, tenantId: ctx.orgId! })
        .returning();
      return msg;
    }),

  updateStatus: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.string(),
      sentAt: z.string().datetime().optional(),
      openedAt: z.string().datetime().optional(),
      repliedAt: z.string().datetime().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const { id, ...updates } = input;
      const setData: Record<string, unknown> = { status: updates.status, updatedAt: new Date() };
      if (updates.sentAt) setData.sentAt = new Date(updates.sentAt);
      if (updates.openedAt) setData.openedAt = new Date(updates.openedAt);
      if (updates.repliedAt) setData.repliedAt = new Date(updates.repliedAt);

      const [msg] = await db
        .update(schema.messages)
        .set(setData)
        .where(and(eq(schema.messages.id, id), eq(schema.messages.tenantId, ctx.orgId!)))
        .returning();
      return msg;
    }),

  getByContact: protectedProcedure
    .input(z.object({ contactId: z.string().uuid(), limit: z.number().default(50) }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      return db
        .select()
        .from(schema.messages)
        .where(and(
          eq(schema.messages.tenantId, ctx.orgId!),
          eq(schema.messages.contactId, input.contactId),
        ))
        .orderBy(schema.messages.createdAt)
        .limit(input.limit);
    }),
});
