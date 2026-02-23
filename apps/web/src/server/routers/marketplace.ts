import { z } from 'zod';
import { router, protectedProcedure, publicProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, ilike, gte, lte, count } from 'drizzle-orm';

export const marketplaceRouter = router({
  listListings: publicProcedure
    .input(z.object({
      category: z.string().optional(),
      pricingTier: z.string().optional(),
      minCompatibility: z.number().min(1).max(5).optional(),
      search: z.string().optional(),
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const db = getDb();

      const conditions = [eq(schema.marketplaceListings.isActive, true)];

      if (input.category) {
        conditions.push(eq(schema.marketplaceListings.category, input.category));
      }
      if (input.pricingTier) {
        conditions.push(eq(schema.marketplaceListings.pricingTier, input.pricingTier));
      }
      if (input.minCompatibility) {
        conditions.push(gte(schema.marketplaceListings.compatibilityScore, input.minCompatibility));
      }
      if (input.search) {
        conditions.push(ilike(schema.marketplaceListings.name, `%${input.search}%`));
      }

      const where = and(...conditions);

      const listings = await db
        .select()
        .from(schema.marketplaceListings)
        .where(where)
        .orderBy(desc(schema.marketplaceListings.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.marketplaceListings)
        .where(where);

      return { listings, total: total?.count ?? 0 };
    }),

  getListing: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [listing] = await db
        .select()
        .from(schema.marketplaceListings)
        .where(eq(schema.marketplaceListings.slug, input.slug))
        .limit(1);

      return listing ?? null;
    }),

  getReviews: protectedProcedure
    .input(z.object({
      listingId: z.string().uuid(),
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const db = getDb();

      const reviews = await db
        .select()
        .from(schema.marketplaceReviews)
        .where(eq(schema.marketplaceReviews.listingId, input.listingId))
        .orderBy(desc(schema.marketplaceReviews.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.marketplaceReviews)
        .where(eq(schema.marketplaceReviews.listingId, input.listingId));

      return { reviews, total: total?.count ?? 0 };
    }),

  createReview: protectedProcedure
    .input(z.object({
      listingId: z.string().uuid(),
      rating: z.number().int().min(1).max(5),
      reviewText: z.string().min(1),
      reviewType: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [review] = await db
        .insert(schema.marketplaceReviews)
        .values({
          tenantId: ctx.orgId!,
          listingId: input.listingId,
          rating: input.rating,
          reviewText: input.reviewText,
          reviewType: input.reviewType,
        })
        .returning();

      return review;
    }),

  getRecommendations: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();

      const recommendations = await db
        .select()
        .from(schema.marketplaceRecommendations)
        .where(eq(schema.marketplaceRecommendations.tenantId, ctx.orgId!))
        .orderBy(desc(schema.marketplaceRecommendations.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.marketplaceRecommendations)
        .where(eq(schema.marketplaceRecommendations.tenantId, ctx.orgId!));

      return { recommendations, total: total?.count ?? 0 };
    }),

  dismissRecommendation: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [updated] = await db
        .update(schema.marketplaceRecommendations)
        .set({ outcome: 'dismissed' })
        .where(
          and(
            eq(schema.marketplaceRecommendations.id, input.id),
            eq(schema.marketplaceRecommendations.tenantId, ctx.orgId!),
          ),
        )
        .returning();

      return updated ?? null;
    }),

  startSetupSession: protectedProcedure
    .input(z.object({ listingId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [session] = await db
        .insert(schema.marketplaceSetupSessions)
        .values({
          tenantId: ctx.orgId!,
          listingId: input.listingId,
          status: 'pending',
        })
        .returning();

      return session;
    }),

  updateSetupSession: protectedProcedure
    .input(z.object({
      id: z.string().uuid(),
      status: z.string().min(1),
      stepsCompleted: z.array(z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();

      const updates: Record<string, unknown> = { status: input.status };
      if (input.stepsCompleted) {
        updates.stepsCompleted = input.stepsCompleted;
      }
      if (input.status === 'completed') {
        updates.completedAt = new Date();
      }

      const [updated] = await db
        .update(schema.marketplaceSetupSessions)
        .set(updates)
        .where(
          and(
            eq(schema.marketplaceSetupSessions.id, input.id),
            eq(schema.marketplaceSetupSessions.tenantId, ctx.orgId!),
          ),
        )
        .returning();

      return updated ?? null;
    }),
});
