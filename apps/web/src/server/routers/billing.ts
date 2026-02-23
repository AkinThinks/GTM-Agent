import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { PLAN_LIMITS } from '@gtm/shared';
import type { PlanTier } from '@gtm/shared';

export const billingRouter = router({
  plans: protectedProcedure.query(async () => {
    const plans: Array<{
      id: PlanTier;
      name: string;
      priceMonthly: number;
      limits: (typeof PLAN_LIMITS)[PlanTier];
    }> = [
      { id: 'free', name: 'Free', priceMonthly: 0, limits: PLAN_LIMITS.free },
      { id: 'starter', name: 'Starter', priceMonthly: 49, limits: PLAN_LIMITS.starter },
      { id: 'pro', name: 'Pro', priceMonthly: 199, limits: PLAN_LIMITS.pro },
      { id: 'enterprise', name: 'Enterprise', priceMonthly: -1, limits: PLAN_LIMITS.enterprise },
    ];

    return plans;
  }),

  currentPlan: protectedProcedure.query(async () => {
    // In production, look up the tenant's Stripe subscription
    return {
      plan: 'pro' as PlanTier,
      status: 'active' as const,
      limits: PLAN_LIMITS.pro,
    };
  }),

  createCheckout: protectedProcedure
    .input(z.object({ plan: z.enum(['starter', 'pro', 'enterprise']) }))
    .mutation(async ({ input }) => {
      // In production, create a Stripe Checkout session
      // const session = await stripe.checkout.sessions.create({ ... });
      return {
        checkoutUrl: `https://checkout.stripe.com/placeholder?plan=${input.plan}`,
      };
    }),

  createPortalSession: protectedProcedure.mutation(async () => {
    // In production, create a Stripe Customer Portal session
    return {
      portalUrl: 'https://billing.stripe.com/placeholder',
    };
  }),
});
