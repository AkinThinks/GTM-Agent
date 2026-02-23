import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and } from 'drizzle-orm';

export const briefingsRouter = router({
  getLatest: protectedProcedure
    .input(z.object({
      type: z.enum(['morning', 'evening', 'weekly', 'alert']).optional(),
    }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = input?.type
        ? and(eq(schema.briefings.type, input.type))
        : undefined;

      const [latest] = await db
        .select()
        .from(schema.briefings)
        .where(conditions)
        .orderBy(desc(schema.briefings.generatedAt))
        .limit(1);

      return latest ?? null;
    }),

  getHistory: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(50).default(10),
      offset: z.number().min(0).default(0),
      type: z.enum(['morning', 'evening', 'weekly', 'alert']).optional(),
    }))
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = input.type
        ? eq(schema.briefings.type, input.type)
        : undefined;

      const items = await db
        .select()
        .from(schema.briefings)
        .where(conditions)
        .orderBy(desc(schema.briefings.generatedAt))
        .limit(input.limit)
        .offset(input.offset);

      return items;
    }),

  getByType: protectedProcedure
    .input(z.object({
      type: z.enum(['morning', 'evening', 'weekly', 'alert']),
      limit: z.number().min(1).max(20).default(5),
    }))
    .query(async ({ input }) => {
      const db = getDb();
      return db
        .select()
        .from(schema.briefings)
        .where(eq(schema.briefings.type, input.type))
        .orderBy(desc(schema.briefings.generatedAt))
        .limit(input.limit);
    }),

  generate: protectedProcedure.mutation(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;
    const today = new Date().toISOString().split('T')[0]!;

    const content = {
      narrative: 'Your GTM agent is getting started. Complete onboarding to see your first briefing.',
      metrics: {
        meetingsBooked: 0,
        repliesReceived: 0,
        emailsSent: 0,
        contactsEngaged: 0,
      },
      highlights: [],
    };

    const [briefing] = await db
      .insert(schema.briefings)
      .values({
        tenantId,
        date: today,
        type: 'morning',
        content,
      })
      .returning();

    return briefing;
  }),

  generateByType: protectedProcedure
    .input(z.object({
      type: z.enum(['morning', 'evening', 'weekly', 'alert']),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;
      const today = new Date().toISOString().split('T')[0]!;

      // In production, calls generateBriefing(tenantId, type) from @gtm/agent-core
      const content = {
        narrative: `${input.type.charAt(0).toUpperCase() + input.type.slice(1)} briefing generated. Connect your agent to see real insights.`,
        metrics: {
          meetingsBooked: 0,
          repliesReceived: 0,
          emailsSent: 0,
          contactsEngaged: 0,
        },
        highlights: [],
      };

      const [briefing] = await db
        .insert(schema.briefings)
        .values({
          tenantId,
          date: today,
          type: input.type,
          content,
        })
        .returning();

      return briefing;
    }),

  getSettings: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const [settings] = await db
      .select()
      .from(schema.briefingSettings)
      .where(eq(schema.briefingSettings.tenantId, ctx.orgId!))
      .limit(1);

    return settings ?? null;
  }),

  updateSettings: protectedProcedure
    .input(z.object({
      morningEnabled: z.boolean().optional(),
      morningTime: z.string().optional(),
      eveningEnabled: z.boolean().optional(),
      eveningTime: z.string().optional(),
      weeklyEnabled: z.boolean().optional(),
      weeklyDay: z.number().min(0).max(6).optional(),
      weeklyTime: z.string().optional(),
      deliveryChannels: z.array(z.string()).optional(),
      timezone: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [existing] = await db
        .select({ id: schema.briefingSettings.id })
        .from(schema.briefingSettings)
        .where(eq(schema.briefingSettings.tenantId, tenantId))
        .limit(1);

      if (existing) {
        const [updated] = await db
          .update(schema.briefingSettings)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(schema.briefingSettings.id, existing.id))
          .returning();
        return updated;
      }

      const [created] = await db
        .insert(schema.briefingSettings)
        .values({ tenantId, ...input })
        .returning();
      return created;
    }),
});
