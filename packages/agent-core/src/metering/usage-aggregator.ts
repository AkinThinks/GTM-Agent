/**
 * Usage Aggregator
 *
 * Aggregates per-tenant usage for billing, limits enforcement, and dashboards.
 * Supports both real-time (in-memory) and historical (DB-backed) aggregation.
 */
import { createLogger, type PlanTier, PLAN_LIMITS } from '@gtm/shared';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq, and } from 'drizzle-orm';
import type { TokenUsageRecord, TenantTokenSummary } from './token-counter.js';

const logger = createLogger('usage-aggregator');

export interface UsagePeriod {
  tenantId: string;
  period: string; // YYYY-MM
  runs: number;
  completedRuns: number;
  failedRuns: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  costCents: number;
  toolCalls: Record<string, number>;
  connectorCalls: Record<string, number>;
  browserSessions: number;
  webhookDeliveries: number;
}

export interface UsageLimitCheck {
  allowed: boolean;
  resource: string;
  current: number;
  limit: number;
  percentUsed: number;
}

/**
 * Get the current billing period string (YYYY-MM).
 */
export function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Aggregate token records into a tenant summary.
 */
export function aggregateTokenRecords(
  tenantId: string,
  period: string,
  records: TokenUsageRecord[],
): TenantTokenSummary {
  const tenantRecords = records.filter(
    (r) => r.tenantId === tenantId && r.timestamp.startsWith(period),
  );

  const modelBreakdown: TenantTokenSummary['modelBreakdown'] = {};

  for (const record of tenantRecords) {
    if (!modelBreakdown[record.model]) {
      modelBreakdown[record.model] = { promptTokens: 0, completionTokens: 0, costCents: 0 };
    }
    modelBreakdown[record.model].promptTokens += record.promptTokens;
    modelBreakdown[record.model].completionTokens += record.completionTokens;
    modelBreakdown[record.model].costCents += record.costCents;
  }

  return {
    tenantId,
    period,
    totalPromptTokens: tenantRecords.reduce((sum, r) => sum + r.promptTokens, 0),
    totalCompletionTokens: tenantRecords.reduce((sum, r) => sum + r.completionTokens, 0),
    totalTokens: tenantRecords.reduce((sum, r) => sum + r.totalTokens, 0),
    totalCostCents: tenantRecords.reduce((sum, r) => sum + r.costCents, 0),
    runCount: new Set(tenantRecords.map((r) => r.runId)).size,
    modelBreakdown,
  };
}

/**
 * Check if a tenant can perform an action based on plan limits.
 */
export function checkUsageLimit(
  plan: PlanTier,
  resource: keyof typeof limitCheckers,
  currentUsage: number,
): UsageLimitCheck {
  const limits = PLAN_LIMITS[plan];
  const checker = limitCheckers[resource];
  const limit = checker(limits);

  // -1 means unlimited (enterprise)
  if (limit === -1) {
    return { allowed: true, resource, current: currentUsage, limit: -1, percentUsed: 0 };
  }

  const percentUsed = limit > 0 ? Math.round((currentUsage / limit) * 100) : 0;

  return {
    allowed: currentUsage < limit,
    resource,
    current: currentUsage,
    limit,
    percentUsed,
  };
}

const limitCheckers = {
  runs: (limits: typeof PLAN_LIMITS.free) => limits.maxRunsPerMonth,
  tokens: (limits: typeof PLAN_LIMITS.free) => limits.maxTokensPerMonth,
  integrations: (limits: typeof PLAN_LIMITS.free) => limits.maxIntegrations,
  contacts: (limits: typeof PLAN_LIMITS.free) => limits.maxContacts,
  teamMembers: (limits: typeof PLAN_LIMITS.free) => limits.maxTeamMembers,
  webhookEndpoints: (limits: typeof PLAN_LIMITS.free) => limits.maxWebhookEndpoints,
  customTools: (limits: typeof PLAN_LIMITS.free) => limits.maxCustomTools,
  browserSessions: (limits: typeof PLAN_LIMITS.free) => limits.maxBrowserSessions,
  apiKeys: (limits: typeof PLAN_LIMITS.free) => limits.maxApiKeys,
} as const;

/**
 * Check all limits for a tenant and return warnings for any approaching limits.
 */
export function checkAllLimits(
  plan: PlanTier,
  usage: Partial<Record<keyof typeof limitCheckers, number>>,
): UsageLimitCheck[] {
  const results: UsageLimitCheck[] = [];

  for (const [resource, currentUsage] of Object.entries(usage)) {
    if (resource in limitCheckers) {
      results.push(checkUsageLimit(plan, resource as keyof typeof limitCheckers, currentUsage ?? 0));
    }
  }

  return results;
}

/**
 * Get resources that are at 80%+ usage (for warning notifications).
 */
export function getUsageWarnings(
  plan: PlanTier,
  usage: Partial<Record<keyof typeof limitCheckers, number>>,
): UsageLimitCheck[] {
  return checkAllLimits(plan, usage).filter((check) => check.percentUsed >= 80 && check.limit !== -1);
}

/**
 * Calculate overage charges for usage-based billing.
 * Returns overage cost in cents for each exceeded resource.
 */
export function calculateOverage(
  plan: PlanTier,
  usage: { runs: number; tokens: number },
): { overageRuns: number; overageTokens: number; overageCostCents: number } {
  const limits = PLAN_LIMITS[plan];

  // No overage on enterprise (unlimited)
  if (plan === 'enterprise') {
    return { overageRuns: 0, overageTokens: 0, overageCostCents: 0 };
  }

  const overageRuns = Math.max(0, usage.runs - limits.maxRunsPerMonth);
  const overageTokens = Math.max(0, usage.tokens - limits.maxTokensPerMonth);

  // Overage pricing (per unit over limit)
  const overagePricing = {
    free: { perRun: 10, per100kTokens: 5 },     // $0.10/run, $0.05/100K tokens
    starter: { perRun: 8, per100kTokens: 4 },    // $0.08/run, $0.04/100K tokens
    pro: { perRun: 5, per100kTokens: 3 },         // $0.05/run, $0.03/100K tokens
    enterprise: { perRun: 0, per100kTokens: 0 },
  };

  const pricing = overagePricing[plan];
  const runOverageCost = overageRuns * pricing.perRun;
  const tokenOverageCost = Math.ceil((overageTokens / 100_000) * pricing.per100kTokens);

  return {
    overageRuns,
    overageTokens,
    overageCostCents: runOverageCost + tokenOverageCost,
  };
}

/**
 * Generate a billing summary for a tenant's period.
 */
export function generateBillingSummary(
  plan: PlanTier,
  usage: UsagePeriod,
): {
  plan: PlanTier;
  period: string;
  basePriceCents: number;
  overageCostCents: number;
  totalCents: number;
  llmCostCents: number;
  marginPercent: number;
} {
  const basePrices: Record<PlanTier, number> = {
    free: 0,
    starter: 4900,      // $49/month
    pro: 14900,          // $149/month (reduced from $199 thanks to Kimi savings)
    enterprise: 0,       // Custom pricing
  };

  const basePriceCents = basePrices[plan];
  const overage = calculateOverage(plan, { runs: usage.runs, tokens: usage.totalTokens });
  const totalCents = basePriceCents + overage.overageCostCents;
  const llmCostCents = usage.costCents;

  // Calculate margin (revenue - LLM cost) / revenue
  const marginPercent = totalCents > 0
    ? Math.round(((totalCents - llmCostCents) / totalCents) * 100)
    : 0;

  logger.debug({
    tenantId: usage.tenantId,
    plan,
    period: usage.period,
    basePriceCents,
    overageCostCents: overage.overageCostCents,
    llmCostCents,
    marginPercent,
  }, 'Billing summary generated');

  return {
    plan,
    period: usage.period,
    basePriceCents,
    overageCostCents: overage.overageCostCents,
    totalCents,
    llmCostCents,
    marginPercent,
  };
}

/**
 * Check compute usage for a tenant for the current day.
 * Returns total minutes used, the daily limit, and whether the tenant is over their limit.
 */
export async function checkComputeUsage(tenantId: string): Promise<{
  totalMinutes: number;
  limitMinutes: number;
  isOverLimit: boolean;
  percentUsed: number;
}> {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];

  const [usage] = await db
    .select()
    .from(schema.dailyComputeUsage)
    .where(
      and(
        eq(schema.dailyComputeUsage.tenantId, tenantId),
        eq(schema.dailyComputeUsage.date, today),
      ),
    )
    .limit(1);

  const totalMinutes = usage?.totalMinutes ?? 0;
  const limitMinutes = usage?.limitMinutes ?? 30; // Free tier default
  const percentUsed = limitMinutes > 0 ? Math.round((totalMinutes / limitMinutes) * 100) : 0;

  logger.debug({ tenantId, totalMinutes, limitMinutes, percentUsed }, 'Compute usage check');

  return {
    totalMinutes,
    limitMinutes,
    isOverLimit: totalMinutes >= limitMinutes,
    percentUsed,
  };
}
