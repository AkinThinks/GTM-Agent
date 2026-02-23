import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, and, count, sql, or, ilike } from 'drizzle-orm';

export const skillStoreRouter = router({
  listSkills: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      category: z.string().optional(),
      creator: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const conditions = [];

      // Visibility: official skills + published community skills + current tenant's custom skills
      conditions.push(
        or(
          eq(schema.skills.creator, 'official'),
          and(
            eq(schema.skills.isPublished, true),
            eq(schema.skills.creator, 'community'),
          ),
          eq(schema.skills.creatorTenantId, tenantId),
        ),
      );

      if (input.category) {
        conditions.push(eq(schema.skills.category, input.category));
      }

      if (input.creator) {
        conditions.push(eq(schema.skills.creator, input.creator));
      }

      if (input.search) {
        const pattern = `%${input.search}%`;
        conditions.push(ilike(schema.skills.name, pattern));
      }

      const where = and(...conditions);

      const skills = await db
        .select()
        .from(schema.skills)
        .where(where)
        .orderBy(desc(schema.skills.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.skills)
        .where(where);

      return { skills, total: total?.count ?? 0 };
    }),

  getSkill: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [skill] = await db
        .select()
        .from(schema.skills)
        .where(eq(schema.skills.slug, input.slug))
        .limit(1);

      return skill ?? null;
    }),

  install: protectedProcedure
    .input(z.object({
      skillId: z.string().uuid(),
      config: z.record(z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Upsert into skill_installations
      const [installation] = await db
        .insert(schema.skillInstallations)
        .values({
          tenantId,
          skillId: input.skillId,
          config: input.config ?? {},
          isActive: true,
        })
        .onConflictDoUpdate({
          target: [schema.skillInstallations.tenantId, schema.skillInstallations.skillId],
          set: {
            isActive: true,
            config: input.config ?? {},
            updatedAt: new Date(),
          },
        })
        .returning();

      // Increment install count on the skill
      await db
        .update(schema.skills)
        .set({ installCount: sql`install_count + 1` })
        .where(eq(schema.skills.id, input.skillId));

      return installation;
    }),

  uninstall: protectedProcedure
    .input(z.object({
      skillId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Set isActive=false on the installation
      const [updated] = await db
        .update(schema.skillInstallations)
        .set({
          isActive: false,
          updatedAt: new Date(),
        })
        .where(and(
          eq(schema.skillInstallations.tenantId, tenantId),
          eq(schema.skillInstallations.skillId, input.skillId),
        ))
        .returning();

      // Decrement install count on the skill
      await db
        .update(schema.skills)
        .set({ installCount: sql`install_count - 1` })
        .where(eq(schema.skills.id, input.skillId));

      return updated ?? null;
    }),

  getMySkills: protectedProcedure
    .query(async ({ ctx }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Installed skills (active installations joined with skills)
      const installed = await db
        .select({
          installation: schema.skillInstallations,
          skill: schema.skills,
        })
        .from(schema.skillInstallations)
        .innerJoin(schema.skills, eq(schema.skillInstallations.skillId, schema.skills.id))
        .where(and(
          eq(schema.skillInstallations.tenantId, tenantId),
          eq(schema.skillInstallations.isActive, true),
        ))
        .orderBy(desc(schema.skillInstallations.installedAt));

      // Custom skills created by this tenant (may or may not be installed)
      const custom = await db
        .select()
        .from(schema.skills)
        .where(and(
          eq(schema.skills.creator, 'custom'),
          eq(schema.skills.creatorTenantId, tenantId),
        ))
        .orderBy(desc(schema.skills.createdAt));

      return { installed, custom };
    }),

  createCustomSkill: protectedProcedure
    .input(z.object({
      name: z.string().min(1),
      description: z.string().min(1),
      category: z.string().min(1),
      openclawToolName: z.string().optional(),
      config: z.record(z.unknown()).optional(),
      tags: z.array(z.string()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const slug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      // Create the skill
      const [skill] = await db
        .insert(schema.skills)
        .values({
          name: input.name,
          slug,
          description: input.description,
          category: input.category,
          creator: 'custom',
          creatorTenantId: tenantId,
          openclawToolName: input.openclawToolName ?? null,
          config: input.config ?? {},
          isPublished: false,
          tags: input.tags ?? [],
        })
        .returning();

      // Auto-install the custom skill for this tenant
      await db
        .insert(schema.skillInstallations)
        .values({
          tenantId,
          skillId: skill.id,
          config: input.config ?? {},
          isActive: true,
        });

      return skill;
    }),

  publishSkill: protectedProcedure
    .input(z.object({
      skillId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Verify the skill belongs to this tenant
      const [skill] = await db
        .select()
        .from(schema.skills)
        .where(and(
          eq(schema.skills.id, input.skillId),
          eq(schema.skills.creatorTenantId, tenantId),
        ))
        .limit(1);

      if (!skill) {
        return null;
      }

      const [updated] = await db
        .update(schema.skills)
        .set({
          isPublished: true,
          updatedAt: new Date(),
        })
        .where(eq(schema.skills.id, input.skillId))
        .returning();

      return updated ?? null;
    }),

  reviewSkill: protectedProcedure
    .input(z.object({
      skillId: z.string().uuid(),
      rating: z.number().int().min(1).max(5),
      reviewText: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [review] = await db
        .insert(schema.skillReviews)
        .values({
          tenantId,
          skillId: input.skillId,
          rating: input.rating,
          reviewText: input.reviewText,
        })
        .returning();

      // Recompute average rating for the skill
      const [avg] = await db
        .select({ avg: sql<string>`avg(rating)` })
        .from(schema.skillReviews)
        .where(eq(schema.skillReviews.skillId, input.skillId));

      if (avg?.avg) {
        await db
          .update(schema.skills)
          .set({ averageRating: avg.avg })
          .where(eq(schema.skills.id, input.skillId));
      }

      return review;
    }),

  getReviews: protectedProcedure
    .input(z.object({
      skillId: z.string().uuid(),
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
    }))
    .query(async ({ input }) => {
      const db = getDb();

      const reviews = await db
        .select()
        .from(schema.skillReviews)
        .where(eq(schema.skillReviews.skillId, input.skillId))
        .orderBy(desc(schema.skillReviews.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db
        .select({ count: count() })
        .from(schema.skillReviews)
        .where(eq(schema.skillReviews.skillId, input.skillId));

      return { reviews, total: total?.count ?? 0 };
    }),
});
