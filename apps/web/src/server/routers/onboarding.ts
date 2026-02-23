import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq } from 'drizzle-orm';

export const onboardingRouter = router({
  getState: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const [state] = await db
      .select()
      .from(schema.onboardingState)
      .where(eq(schema.onboardingState.tenantId, ctx.orgId!))
      .limit(1);

    return state ?? null;
  }),

  saveStep: protectedProcedure
    .input(z.object({
      step: z.number().min(1).max(5),
      data: z.record(z.unknown()),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      const [existing] = await db
        .select({ id: schema.onboardingState.id })
        .from(schema.onboardingState)
        .where(eq(schema.onboardingState.tenantId, tenantId))
        .limit(1);

      const stepData: Record<string, unknown> = {
        currentStep: input.step,
        updatedAt: new Date(),
        ...input.data,
      };

      if (existing) {
        const [updated] = await db
          .update(schema.onboardingState)
          .set(stepData)
          .where(eq(schema.onboardingState.id, existing.id))
          .returning();
        return updated;
      }

      const [created] = await db
        .insert(schema.onboardingState)
        .values({ tenantId, ...stepData })
        .returning();
      return created;
    }),

  parseICP: protectedProcedure
    .input(z.object({ rawDescription: z.string().min(1) }))
    .mutation(async ({ input }) => {
      // Call LLM to parse raw ICP text into structured format
      // In production, this imports callLLM from @gtm/agent-core
      // For now, return a structured placeholder that the frontend can display
      const structured = {
        segments: [
          { name: 'Primary', description: input.rawDescription, priority: 'primary' as const },
        ],
        industries: [],
        companySize: '',
        titles: [],
        geography: [],
        summary: input.rawDescription,
      };

      return structured;
    }),

  complete: protectedProcedure.mutation(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    const [updated] = await db
      .update(schema.onboardingState)
      .set({ completedAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.onboardingState.tenantId, tenantId))
      .returning();

    return updated ?? null;
  }),

  /** Get or create a conversation session ID for OpenClaw-powered onboarding. */
  getConversationSessionId: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const tenantId = ctx.orgId!;

    // Ensure onboarding state exists
    const [state] = await db
      .select()
      .from(schema.onboardingState)
      .where(eq(schema.onboardingState.tenantId, tenantId))
      .limit(1);

    if (!state) {
      const [created] = await db
        .insert(schema.onboardingState)
        .values({ tenantId, currentStep: 1 })
        .returning();
      return {
        sessionId: `onboarding-${created.id}`,
        isComplete: false,
      };
    }

    return {
      sessionId: `onboarding-${state.id}`,
      isComplete: !!state.completedAt,
    };
  }),

  /** Called by the OpenClaw agent tool when onboarding conversation is complete. */
  completeWithProfile: protectedProcedure
    .input(z.object({
      workflowProfile: z.record(z.unknown()),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const tenantId = ctx.orgId!;

      // Create workflow profile
      await db
        .insert(schema.workflowProfiles)
        .values({
          tenantId,
          ...input.workflowProfile,
        })
        .onConflictDoNothing();

      // Mark onboarding complete
      await db
        .update(schema.onboardingState)
        .set({ completedAt: new Date(), updatedAt: new Date() })
        .where(eq(schema.onboardingState.tenantId, tenantId));

      return { success: true };
    }),
});
