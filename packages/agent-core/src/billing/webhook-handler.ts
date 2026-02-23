import Stripe from 'stripe';
import { createLogger } from '@gtm/shared';
import type { PlanTier } from '@gtm/shared';
import { getStripe, resolvePlanFromPrice } from './stripe-client.js';

const logger = createLogger('stripe-webhooks');

// ---------- Webhook event types we care about ----------

export interface SubscriptionEvent {
  type: 'subscription.created' | 'subscription.updated' | 'subscription.deleted' | 'subscription.trial_ending';
  customerId: string;
  subscriptionId: string;
  plan: PlanTier;
  status: Stripe.Subscription.Status;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  metadata: Record<string, string>;
}

export interface CheckoutEvent {
  type: 'checkout.completed';
  customerId: string;
  subscriptionId: string | null;
  plan: PlanTier;
  metadata: Record<string, string>;
}

export interface InvoiceEvent {
  type: 'invoice.paid' | 'invoice.payment_failed';
  customerId: string;
  subscriptionId: string | null;
  amountPaidCents: number;
  currency: string;
}

export type BillingEvent = SubscriptionEvent | CheckoutEvent | InvoiceEvent;

// ---------- Webhook handler ----------

export type BillingEventHandler = (event: BillingEvent) => Promise<void>;

let _handler: BillingEventHandler | null = null;

export function setBillingEventHandler(handler: BillingEventHandler): void {
  _handler = handler;
}

/**
 * Verify and process a Stripe webhook event.
 * Call this from your API route with the raw body and signature header.
 */
export async function handleStripeWebhook(
  rawBody: string | Buffer,
  signature: string,
): Promise<{ received: boolean; type: string }> {
  const stripe = getStripe();
  const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET'];

  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not set');
  }

  const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

  logger.info({ type: event.type, id: event.id }, 'Processing Stripe webhook');

  const billingEvent = mapStripeEvent(event);

  if (billingEvent && _handler) {
    try {
      await _handler(billingEvent);
    } catch (error) {
      logger.error({ error, eventType: event.type }, 'Billing event handler failed');
      throw error;
    }
  }

  return { received: true, type: event.type };
}

// ---------- Event mapping ----------

function mapStripeEvent(event: Stripe.Event): BillingEvent | null {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      return {
        type: 'checkout.completed',
        customerId: session.customer as string,
        subscriptionId: session.subscription as string | null,
        plan: resolvePlanFromSubscriptionOrMetadata(session),
        metadata: (session.metadata ?? {}) as Record<string, string>,
      };
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      const priceId = sub.items.data[0]?.price.id ?? '';
      const typeMap: Record<string, SubscriptionEvent['type']> = {
        'customer.subscription.created': 'subscription.created',
        'customer.subscription.updated': 'subscription.updated',
        'customer.subscription.deleted': 'subscription.deleted',
      };
      const firstItem = sub.items.data[0];
      return {
        type: typeMap[event.type]!,
        customerId: sub.customer as string,
        subscriptionId: sub.id,
        plan: resolvePlanFromPrice(priceId),
        status: sub.status,
        currentPeriodStart: firstItem ? new Date(firstItem.current_period_start * 1000) : new Date(),
        currentPeriodEnd: firstItem ? new Date(firstItem.current_period_end * 1000) : new Date(),
        cancelAtPeriodEnd: sub.cancel_at_period_end,
        metadata: (sub.metadata ?? {}) as Record<string, string>,
      };
    }

    case 'customer.subscription.trial_will_end': {
      const sub = event.data.object as Stripe.Subscription;
      const priceId = sub.items.data[0]?.price.id ?? '';
      const firstItem = sub.items.data[0];
      return {
        type: 'subscription.trial_ending',
        customerId: sub.customer as string,
        subscriptionId: sub.id,
        plan: resolvePlanFromPrice(priceId),
        status: sub.status,
        currentPeriodStart: firstItem ? new Date(firstItem.current_period_start * 1000) : new Date(),
        currentPeriodEnd: firstItem ? new Date(firstItem.current_period_end * 1000) : new Date(),
        cancelAtPeriodEnd: sub.cancel_at_period_end,
        metadata: (sub.metadata ?? {}) as Record<string, string>,
      };
    }

    case 'invoice.paid':
    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      // Extract subscription ID — Stripe API evolved this field location
      const invoiceAny = invoice as unknown as Record<string, unknown>;
      const subId = typeof invoiceAny['subscription'] === 'string'
        ? invoiceAny['subscription']
        : null;
      return {
        type: event.type === 'invoice.paid' ? 'invoice.paid' : 'invoice.payment_failed',
        customerId: invoice.customer as string,
        subscriptionId: subId,
        amountPaidCents: invoice.amount_paid,
        currency: invoice.currency,
      };
    }

    default:
      logger.debug({ type: event.type }, 'Unhandled Stripe event type');
      return null;
  }
}

function resolvePlanFromSubscriptionOrMetadata(session: Stripe.Checkout.Session): PlanTier {
  const plan = session.metadata?.['plan'] as PlanTier | undefined;
  if (plan && ['free', 'starter', 'pro', 'enterprise'].includes(plan)) {
    return plan;
  }
  return 'free';
}
