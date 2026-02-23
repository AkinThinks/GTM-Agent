import { describe, it, expect } from 'vitest';
import {
  assignVariant,
  calculateSignificance,
  evaluateExperiment,
  requiredSampleSize,
} from '../campaigns/ab-testing.js';
import type { Variant, ExperimentMetrics } from '../campaigns/ab-testing.js';

describe('A/B Testing - Variant Assignment', () => {
  const variants: Variant[] = [
    { id: 'v1', name: 'Control', isControl: true, trafficPercent: 50, config: {} },
    { id: 'v2', name: 'Treatment', isControl: false, trafficPercent: 50, config: {} },
  ];

  it('assigns variants deterministically', () => {
    const assignment1 = assignVariant('contact-1', 'exp-1', variants);
    const assignment2 = assignVariant('contact-1', 'exp-1', variants);
    expect(assignment1.id).toBe(assignment2.id);
  });

  it('distributes across variants', () => {
    const assignments = new Map<string, number>();
    for (let i = 0; i < 1000; i++) {
      const variant = assignVariant(`contact-${i}`, 'exp-1', variants);
      assignments.set(variant.id, (assignments.get(variant.id) ?? 0) + 1);
    }
    // Both variants should have assignments (rough 50/50 with some variance)
    expect(assignments.get('v1')).toBeGreaterThan(0);
    expect(assignments.get('v2')).toBeGreaterThan(0);
  });

  it('handles uneven traffic splits', () => {
    const uneven: Variant[] = [
      { id: 'v1', name: 'Control', isControl: true, trafficPercent: 90, config: {} },
      { id: 'v2', name: 'Treatment', isControl: false, trafficPercent: 10, config: {} },
    ];

    const assignments = new Map<string, number>();
    for (let i = 0; i < 1000; i++) {
      const variant = assignVariant(`c-${i}`, 'exp-1', uneven);
      assignments.set(variant.id, (assignments.get(variant.id) ?? 0) + 1);
    }

    const controlCount = assignments.get('v1') ?? 0;
    // Control should get significantly more (>70% at least due to hashing)
    expect(controlCount).toBeGreaterThan(700);
  });

  it('throws on empty variants', () => {
    expect(() => assignVariant('c-1', 'e-1', [])).toThrow('No variants defined');
  });
});

describe('A/B Testing - Statistical Significance', () => {
  it('detects significant difference', () => {
    const control: ExperimentMetrics = {
      variantId: 'v1', total: 1000, opened: 200, clicked: 50, replied: 10, converted: 20,
    };
    const treatment: ExperimentMetrics = {
      variantId: 'v2', total: 1000, opened: 300, clicked: 80, replied: 25, converted: 50,
    };

    const result = calculateSignificance(control, treatment, 'converted');
    expect(result.isSignificant).toBe(true);
    expect(result.confidence).toBeGreaterThan(0.95);
    expect(result.zScore).toBeGreaterThan(0);
  });

  it('detects non-significant difference', () => {
    const control: ExperimentMetrics = {
      variantId: 'v1', total: 100, opened: 20, clicked: 5, replied: 2, converted: 3,
    };
    const treatment: ExperimentMetrics = {
      variantId: 'v2', total: 100, opened: 22, clicked: 6, replied: 2, converted: 4,
    };

    const result = calculateSignificance(control, treatment, 'converted');
    expect(result.isSignificant).toBe(false);
  });

  it('handles zero samples', () => {
    const empty: ExperimentMetrics = {
      variantId: 'v1', total: 0, opened: 0, clicked: 0, replied: 0, converted: 0,
    };
    const result = calculateSignificance(empty, empty, 'converted');
    expect(result.confidence).toBe(0);
    expect(result.isSignificant).toBe(false);
  });
});

describe('A/B Testing - Experiment Evaluation', () => {
  it('identifies a winner', () => {
    const variants: Variant[] = [
      { id: 'v1', name: 'Control', isControl: true, trafficPercent: 50, config: {} },
      { id: 'v2', name: 'New Subject', isControl: false, trafficPercent: 50, config: {} },
    ];

    const metrics: ExperimentMetrics[] = [
      { variantId: 'v1', total: 1000, opened: 200, clicked: 50, replied: 10, converted: 20 },
      { variantId: 'v2', total: 1000, opened: 350, clicked: 100, replied: 30, converted: 55 },
    ];

    const result = evaluateExperiment(variants, metrics, 'converted');
    expect(result.winnerId).toBe('v2');
    expect(result.isSignificant).toBe(true);
    expect(result.variants).toHaveLength(2);
  });

  it('returns no winner when not significant', () => {
    const variants: Variant[] = [
      { id: 'v1', name: 'Control', isControl: true, trafficPercent: 50, config: {} },
      { id: 'v2', name: 'Treatment', isControl: false, trafficPercent: 50, config: {} },
    ];

    const metrics: ExperimentMetrics[] = [
      { variantId: 'v1', total: 50, opened: 10, clicked: 5, replied: 1, converted: 2 },
      { variantId: 'v2', total: 50, opened: 11, clicked: 5, replied: 1, converted: 3 },
    ];

    const result = evaluateExperiment(variants, metrics, 'converted');
    expect(result.winnerId).toBeNull();
    expect(result.isSignificant).toBe(false);
  });
});

describe('A/B Testing - Sample Size Calculator', () => {
  it('calculates required sample size', () => {
    const n = requiredSampleSize(0.02, 0.01); // 2% baseline, want to detect 1% lift
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(100000);
  });

  it('needs larger sample for smaller effects', () => {
    const nSmall = requiredSampleSize(0.05, 0.01);
    const nLarge = requiredSampleSize(0.05, 0.05);
    expect(nSmall).toBeGreaterThan(nLarge);
  });
});
