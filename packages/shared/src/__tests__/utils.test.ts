import { describe, it, expect } from 'vitest';
import { generateId, truncate, estimateCostCents } from '../utils.js';

describe('Utils', () => {
  it('generateId returns a valid UUID', () => {
    const id = generateId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('truncate shortens long strings', () => {
    expect(truncate('hello world', 5)).toBe('he...');
    expect(truncate('short', 10)).toBe('short');
    expect(truncate('exact', 5)).toBe('exact');
  });

  it('estimateCostCents calculates token costs', () => {
    const cost = estimateCostCents(1000, 500, 'claude-sonnet-4-20250514');
    expect(cost).toBeGreaterThan(0);
    expect(typeof cost).toBe('number');
  });

  it('estimateCostCents returns higher cost for Opus', () => {
    const sonnetCost = estimateCostCents(10000, 5000, 'claude-sonnet-4-20250514');
    const opusCost = estimateCostCents(10000, 5000, 'claude-opus-4-20250514');
    expect(opusCost).toBeGreaterThan(sonnetCost);
  });
});
