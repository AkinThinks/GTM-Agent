import Stripe from 'stripe';
import { createLogger } from '@gtm/shared';
import type { PlanTier } from '@gtm/shared';

const logger = createLogger('stripe-client');

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    const key = process.env['STRIPE_SECRET_KEY'];
    if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
    _stripe = new Stripe(key, { apiVersion: '2026-01-28.clover' });
  }
  return _stripe;
}

/** Reset client (for testing) */
export function resetStripe(): void {
  _stripe = null;
}

// ---------- Price ID mapping ----------

/**
 * Maps plan tier + billing interval to Stripe Price IDs.
 * These are set via env vars so you can use different Stripe accounts in dev/staging/prod.
 */
export function getStripePriceId(tier: PlanTier, interval: 'monthly' | 'annual'): string | null {
  const map: Record<string, string | undefined> = {
    'starter_monthly': process.env['STRIPE_PRICE_STARTER_MONTHLY'],
    'starter_annual': process.env['STRIPE_PRICE_STARTER_ANNUAL'],
    'pro_monthly': process.env['STRIPE_PRICE_PRO_MONTHLY'],
    'pro_annual': process.env['STRIPE_PRICE_PRO_ANNUAL'],
  };
  return map[`${tier}_${interval}`] ?? null;
}

// ---------- Compute plan price ID mapping ----------

/**
 * Maps compute plan tiers to Stripe Price IDs.
 * The compute billing model charges per desktop-hour tier rather than per-run.
 */
const COMPUTE_PLAN_PRICE_IDS: Record<string, string> = {
  starter: process.env['STRIPE_COMPUTE_STARTER_PRICE_ID'] ?? 'price_compute_starter',
  growth: process.env['STRIPE_COMPUTE_GROWTH_PRICE_ID'] ?? 'price_compute_growth',
  team: process.env['STRIPE_COMPUTE_TEAM_PRICE_ID'] ?? 'price_compute_team',
  enterprise: process.env['STRIPE_COMPUTE_ENTERPRISE_PRICE_ID'] ?? 'price_compute_enterprise',
};

/**
 * Resolve a Stripe Price ID for a compute plan tier.
 * Returns null for the free tier (no Stripe price needed).
 */
export function getComputePlanPriceId(tier: string): string | null {
  if (tier === 'free') return null;
  return COMPUTE_PLAN_PRICE_IDS[tier] ?? null;
}

// ---------- Customer management ----------

export async function findOrCreateCustomer(
  userId: string,
  orgId: string | null,
  email: string,
  name?: string,
): Promise<Stripe.Customer> {
  const stripe = getStripe();

  // Search by metadata first
  const existing = await stripe.customers.search({
    query: `metadata["userId"]:"${userId}"`,
    limit: 1,
  });

  if (existing.data.length > 0) {
    return existing.data[0];
  }

  const customer = await stripe.customers.create({
    email,
    name,
    metadata: { userId, orgId: orgId ?? '', platform: 'sales-parrot' },
  });

  logger.info({ customerId: customer.id, userId }, 'Created Stripe customer');
  return customer;
}

// ---------- Checkout ----------

export async function createCheckoutSession(
  customerId: string,
  priceId: string,
  successUrl: string,
  cancelUrl: string,
  metadata?: Record<string, string>,
): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    subscription_data: { metadata },
    allow_promotion_codes: true,
    billing_address_collection: 'auto',
    tax_id_collection: { enabled: true },
  });

  logger.info({ sessionId: session.id, customerId, priceId }, 'Created checkout session');
  return session;
}

/**
 * Create a checkout session for a compute plan tier.
 * Resolves the price ID from the tier name automatically.
 */
export async function createComputePlanCheckout(
  customerId: string,
  computeTier: string,
  successUrl: string,
  cancelUrl: string,
  seats?: number,
  metadata?: Record<string, string>,
): Promise<Stripe.Checkout.Session> {
  const priceId = getComputePlanPriceId(computeTier);
  if (!priceId) {
    throw new Error(`No Stripe price configured for compute tier: ${computeTier}`);
  }

  const quantity = seats && seats > 1 ? seats : 1;

  return createCheckoutSession(
    customerId,
    priceId,
    successUrl,
    cancelUrl,
    { ...metadata, computeTier, seats: String(quantity) },
  );
}

// ---------- Customer Portal ----------

export async function createPortalSession(
  customerId: string,
  returnUrl: string,
): Promise<Stripe.BillingPortal.Session> {
  const stripe = getStripe();

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });

  return session;
}

// ---------- Subscription helpers ----------

export async function getActiveSubscription(
  customerId: string,
): Promise<Stripe.Subscription | null> {
  const stripe = getStripe();

  const subs = await stripe.subscriptions.list({
    customer: customerId,
    status: 'active',
    limit: 1,
    expand: ['data.items.data.price'],
  });

  return subs.data[0] ?? null;
}

export async function cancelSubscription(
  subscriptionId: string,
  immediately = false,
): Promise<Stripe.Subscription> {
  const stripe = getStripe();

  if (immediately) {
    return stripe.subscriptions.cancel(subscriptionId);
  }

  return stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });
}

// ---------- Usage-based billing ----------

export async function reportUsage(
  meterId: string,
  quantity: number,
  customerId: string,
  timestamp?: number,
): Promise<Stripe.Billing.MeterEvent | null> {
  const stripe = getStripe();

  try {
    // Use Billing Meter Events API (replaces deprecated createUsageRecord)
    const event = await stripe.billing.meterEvents.create({
      event_name: meterId,
      payload: {
        value: String(quantity),
        stripe_customer_id: customerId,
      },
      timestamp: timestamp ?? Math.floor(Date.now() / 1000),
    });
    return event;
  } catch (error) {
    logger.error({ error, meterId, quantity }, 'Failed to report usage');
    throw error;
  }
}

// ---------- Plan resolution from price ----------

const PRICE_TO_PLAN = new Map<string, PlanTier>();

export function registerPriceMapping(priceId: string, tier: PlanTier): void {
  PRICE_TO_PLAN.set(priceId, tier);
}

export function resolvePlanFromPrice(priceId: string): PlanTier {
  // Check env-based mapping (legacy run-based plans)
  for (const tier of ['starter', 'pro'] as PlanTier[]) {
    for (const interval of ['monthly', 'annual'] as const) {
      if (getStripePriceId(tier, interval) === priceId) {
        return tier;
      }
    }
  }

  // Check compute plan price mappings
  for (const [tier, computePriceId] of Object.entries(COMPUTE_PLAN_PRICE_IDS)) {
    if (computePriceId === priceId) {
      // Map compute tiers to legacy PlanTier for backward compatibility
      if (tier === 'starter') return 'starter';
      if (tier === 'growth' || tier === 'team') return 'pro';
      if (tier === 'enterprise') return 'enterprise';
    }
  }

  // Check registered mappings
  return PRICE_TO_PLAN.get(priceId) ?? 'free';
}

/**
 * Resolve a compute plan tier from a Stripe price ID.
 * Returns the compute-specific tier name (starter/growth/team/enterprise).
 */
export function resolveComputeTierFromPrice(priceId: string): string | null {
  for (const [tier, computePriceId] of Object.entries(COMPUTE_PLAN_PRICE_IDS)) {
    if (computePriceId === priceId) {
      return tier;
    }
  }
  return null;
}
