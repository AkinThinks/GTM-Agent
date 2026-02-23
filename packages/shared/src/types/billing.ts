/**
 * Billing types for SalesParrot.
 *
 * The primary billing model is compute-based (desktop hours/day).
 * See compute-billing.ts for COMPUTE_PLAN_PRICING and COMPUTE_PLAN_LIMITS.
 *
 * Legacy run-based types below are kept for backward compatibility
 * with existing metering code. New features should use compute-billing types.
 */

// Re-export compute billing as the primary model
export type { ComputePlanTier, ComputePlanPricing, ComputePlanLimits, ComputeSession, DailyComputeUsage } from './compute-billing.js';
export { COMPUTE_PLAN_PRICING, COMPUTE_PLAN_LIMITS } from './compute-billing.js';

// --- Legacy run-based types (backward compatibility) ---

/** @deprecated Use ComputePlanTier from compute-billing instead */
export type PlanTier = 'free' | 'starter' | 'pro' | 'enterprise';

/** @deprecated Use ComputePlanPricing from compute-billing instead */
export interface PlanPricing {
  tier: PlanTier;
  name: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  description: string;
  highlight?: boolean;
}

/** @deprecated Use COMPUTE_PLAN_PRICING from compute-billing instead */
export const PLAN_PRICING: PlanPricing[] = [
  { tier: 'free', name: 'Free', monthlyPriceCents: 0, annualPriceCents: 0, description: '30 min/day compute. Get started for free.' },
  { tier: 'starter', name: 'Starter', monthlyPriceCents: 4900, annualPriceCents: 3900, description: '2 hrs/day compute. Solo founders.' },
  { tier: 'pro', name: 'Growth', monthlyPriceCents: 14900, annualPriceCents: 11900, description: '8 hrs/day compute. Full-time agent.', highlight: true },
  { tier: 'enterprise', name: 'Enterprise', monthlyPriceCents: 0, annualPriceCents: 0, description: 'Unlimited compute. Dedicated instance, SSO, SLA.' },
];

/** @deprecated Use ComputePlanLimits from compute-billing instead */
export interface PlanLimits {
  maxRunsPerMonth: number;
  maxTokensPerMonth: number;
  maxIntegrations: number;
  maxContacts: number;
  maxTeamMembers: number;
  maxWebhookEndpoints: number;
  maxCustomTools: number;
  maxBrowserSessions: number;
  maxApiKeys: number;
  features: string[];
}

/** @deprecated Use COMPUTE_PLAN_LIMITS from compute-billing instead */
export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  free: {
    maxRunsPerMonth: 50,
    maxTokensPerMonth: 100_000,
    maxIntegrations: 3,
    maxContacts: 500,
    maxTeamMembers: 1,
    maxWebhookEndpoints: 1,
    maxCustomTools: 0,
    maxBrowserSessions: 0,
    maxApiKeys: 1,
    features: ['basic_tools', 'webchat', 'webhook_inbound'],
  },
  starter: {
    maxRunsPerMonth: 500,
    maxTokensPerMonth: 1_000_000,
    maxIntegrations: 10,
    maxContacts: 10_000,
    maxTeamMembers: 5,
    maxWebhookEndpoints: 5,
    maxCustomTools: 3,
    maxBrowserSessions: 2,
    maxApiKeys: 3,
    features: [
      'basic_tools', 'webchat', 'slack', 'campaigns',
      'webhook_inbound', 'webhook_outbound', 'custom_api_connectors',
      'api_keys', 'team_management', 'custom_tools',
    ],
  },
  pro: {
    maxRunsPerMonth: 5_000,
    maxTokensPerMonth: 10_000_000,
    maxIntegrations: 50,
    maxContacts: 100_000,
    maxTeamMembers: 25,
    maxWebhookEndpoints: 20,
    maxCustomTools: 20,
    maxBrowserSessions: 10,
    maxApiKeys: 10,
    features: [
      'basic_tools', 'webchat', 'slack', 'whatsapp', 'telegram',
      'campaigns', 'playbooks', 'analytics',
      'webhook_inbound', 'webhook_outbound', 'custom_api_connectors',
      'api_keys', 'team_management', 'custom_tools',
      'browser_automation', 'oauth2_connectors', 'audit_log',
    ],
  },
  enterprise: {
    maxRunsPerMonth: -1,
    maxTokensPerMonth: -1,
    maxIntegrations: -1,
    maxContacts: -1,
    maxTeamMembers: -1,
    maxWebhookEndpoints: -1,
    maxCustomTools: -1,
    maxBrowserSessions: -1,
    maxApiKeys: -1,
    features: [
      'basic_tools', 'webchat', 'slack', 'whatsapp', 'telegram', 'discord',
      'campaigns', 'playbooks', 'analytics',
      'webhook_inbound', 'webhook_outbound', 'custom_api_connectors',
      'api_keys', 'team_management', 'custom_tools',
      'browser_automation', 'oauth2_connectors', 'audit_log',
      'custom_models', 'sso', 'dedicated_instance', 'priority_support',
      'custom_browser_sessions', 'ip_allowlist', 'sla',
    ],
  },
};

export interface UsageMetrics {
  tenantId: string;
  period: string; // YYYY-MM
  totalRuns: number;
  completedRuns: number;
  failedRuns: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  estimatedCostCents: number;
  toolCalls: Record<string, number>;
}

export interface StripeSubscription {
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  plan: PlanTier;
  status: 'active' | 'past_due' | 'canceled' | 'trialing';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
}
