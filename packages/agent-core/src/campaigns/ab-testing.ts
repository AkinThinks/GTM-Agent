import { createLogger } from '@gtm/shared';

const logger = createLogger('ab-testing');

export interface Variant {
  id: string;
  name: string;
  isControl: boolean;
  trafficPercent: number;
  config: Record<string, unknown>;
}

export interface ExperimentMetrics {
  variantId: string;
  total: number;
  opened: number;
  clicked: number;
  replied: number;
  converted: number;
}

export interface ExperimentResult {
  winnerId: string | null;
  confidence: number;
  isSignificant: boolean;
  variants: Array<{
    variantId: string;
    name: string;
    conversionRate: number;
    sampleSize: number;
  }>;
}

/**
 * Assign a contact to a variant based on weighted traffic split.
 * Uses deterministic hashing for consistent assignment.
 */
export function assignVariant(
  contactId: string,
  experimentId: string,
  variants: Variant[],
): Variant {
  if (variants.length === 0) {
    throw new Error('No variants defined for experiment');
  }

  if (variants.length === 1) {
    return variants[0];
  }

  // Deterministic hash for consistent assignment
  const hash = simpleHash(`${contactId}:${experimentId}`);
  const bucket = hash % 100;

  let cumulative = 0;
  for (const variant of variants) {
    cumulative += variant.trafficPercent;
    if (bucket < cumulative) {
      return variant;
    }
  }

  // Fallback to last variant
  return variants[variants.length - 1];
}

/**
 * Calculate statistical significance using a two-proportion z-test.
 * Returns a confidence level (0–1) and whether the result is significant.
 */
export function calculateSignificance(
  control: ExperimentMetrics,
  treatment: ExperimentMetrics,
  metric: 'opened' | 'clicked' | 'replied' | 'converted' = 'converted',
): { confidence: number; isSignificant: boolean; zScore: number } {
  const n1 = control.total;
  const n2 = treatment.total;

  if (n1 === 0 || n2 === 0) {
    return { confidence: 0, isSignificant: false, zScore: 0 };
  }

  const p1 = control[metric] / n1;
  const p2 = treatment[metric] / n2;

  // Pooled proportion
  const pooled = (control[metric] + treatment[metric]) / (n1 + n2);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));

  if (se === 0) {
    return { confidence: 0, isSignificant: false, zScore: 0 };
  }

  const zScore = (p2 - p1) / se;
  const confidence = normalCDF(Math.abs(zScore));

  // Significant at p < 0.05 (two-tailed) → z > 1.96
  const isSignificant = Math.abs(zScore) > 1.96;

  logger.debug(
    { controlRate: p1, treatmentRate: p2, zScore, confidence, isSignificant },
    'Calculated A/B test significance',
  );

  return { confidence, isSignificant, zScore };
}

/**
 * Evaluate an experiment with multiple variants.
 * Returns the winning variant (if significant) and metrics.
 */
export function evaluateExperiment(
  variants: Variant[],
  metrics: ExperimentMetrics[],
  primaryMetric: 'opened' | 'clicked' | 'replied' | 'converted' = 'converted',
): ExperimentResult {
  const control = variants.find((v) => v.isControl);
  if (!control) {
    throw new Error('No control variant found');
  }

  const controlMetrics = metrics.find((m) => m.variantId === control.id);
  if (!controlMetrics) {
    throw new Error('No metrics found for control variant');
  }

  let bestVariantId: string | null = null;
  let bestConfidence = 0;
  let isSignificant = false;

  const variantResults = variants.map((variant) => {
    const variantMetrics = metrics.find((m) => m.variantId === variant.id);
    const total = variantMetrics?.total ?? 0;
    const conversions = variantMetrics?.[primaryMetric] ?? 0;
    const conversionRate = total > 0 ? conversions / total : 0;

    if (!variant.isControl && variantMetrics) {
      const sig = calculateSignificance(controlMetrics, variantMetrics, primaryMetric);
      if (sig.isSignificant && sig.confidence > bestConfidence && sig.zScore > 0) {
        bestVariantId = variant.id;
        bestConfidence = sig.confidence;
        isSignificant = true;
      }
    }

    return {
      variantId: variant.id,
      name: variant.name,
      conversionRate,
      sampleSize: total,
    };
  });

  return {
    winnerId: bestVariantId,
    confidence: bestConfidence,
    isSignificant,
    variants: variantResults,
  };
}

/**
 * Minimum sample size needed for significance at 80% power, p < 0.05.
 */
export function requiredSampleSize(
  baselineRate: number,
  minimumDetectableEffect: number,
): number {
  // Standard formula: n = (Z_alpha/2 + Z_beta)^2 * (p1(1-p1) + p2(1-p2)) / (p2 - p1)^2
  const zAlpha = 1.96; // 95% confidence
  const zBeta = 0.84; // 80% power
  const p1 = baselineRate;
  const p2 = baselineRate + minimumDetectableEffect;

  if (p2 <= p1 || p2 >= 1) return Infinity;

  const numerator = Math.pow(zAlpha + zBeta, 2) * (p1 * (1 - p1) + p2 * (1 - p2));
  const denominator = Math.pow(p2 - p1, 2);

  return Math.ceil(numerator / denominator);
}

// --- Helpers ---

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return Math.abs(hash);
}

/**
 * Standard normal CDF approximation (Abramowitz & Stegun).
 */
function normalCDF(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = z < 0 ? -1 : 1;
  z = Math.abs(z) / Math.sqrt(2);

  const t = 1.0 / (1.0 + p * z);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-z * z);

  return 0.5 * (1.0 + sign * y);
}
