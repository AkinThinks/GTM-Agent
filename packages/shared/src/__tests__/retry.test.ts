import { describe, it, expect, vi } from 'vitest';
import { withRetry, CircuitBreaker } from '../retry.js';

describe('withRetry', () => {
  it('returns result on success', async () => {
    const result = await withRetry(() => Promise.resolve(42));
    expect(result).toBe(42);
  });

  it('retries on failure then succeeds', async () => {
    let attempts = 0;
    const result = await withRetry(
      async () => {
        attempts++;
        if (attempts < 3) throw new Error('fail');
        return 'ok';
      },
      { maxRetries: 3, initialDelayMs: 10 },
    );
    expect(result).toBe('ok');
    expect(attempts).toBe(3);
  });

  it('throws after max retries', async () => {
    await expect(
      withRetry(
        () => Promise.reject(new Error('always fails')),
        { maxRetries: 2, initialDelayMs: 10 },
      ),
    ).rejects.toThrow('always fails');
  });

  it('respects shouldRetry predicate', async () => {
    let attempts = 0;
    await expect(
      withRetry(
        async () => {
          attempts++;
          throw new Error('non-retryable');
        },
        { maxRetries: 5, initialDelayMs: 10, shouldRetry: () => false },
      ),
    ).rejects.toThrow('non-retryable');
    expect(attempts).toBe(1);
  });
});

describe('CircuitBreaker', () => {
  it('allows calls in closed state', async () => {
    const cb = new CircuitBreaker({ name: 'test' });
    const result = await cb.execute(() => Promise.resolve('ok'));
    expect(result).toBe('ok');
    expect(cb.getState()).toBe('closed');
  });

  it('opens after threshold failures', async () => {
    const cb = new CircuitBreaker({ name: 'test', failureThreshold: 3 });

    for (let i = 0; i < 3; i++) {
      await expect(cb.execute(() => Promise.reject(new Error('fail')))).rejects.toThrow();
    }

    expect(cb.getState()).toBe('open');
    await expect(cb.execute(() => Promise.resolve('ok'))).rejects.toThrow('Circuit breaker');
  });

  it('resets to closed on success in half-open', async () => {
    const cb = new CircuitBreaker({ name: 'test', failureThreshold: 2, resetTimeoutMs: 10 });

    // Trigger open
    for (let i = 0; i < 2; i++) {
      await expect(cb.execute(() => Promise.reject(new Error('fail')))).rejects.toThrow();
    }
    expect(cb.getState()).toBe('open');

    // Wait for reset timeout
    await new Promise((r) => setTimeout(r, 20));

    // Should probe (half-open) and succeed
    const result = await cb.execute(() => Promise.resolve('recovered'));
    expect(result).toBe('recovered');
    expect(cb.getState()).toBe('closed');
  });

  it('can be manually reset', () => {
    const cb = new CircuitBreaker({ name: 'test', failureThreshold: 1 });
    cb.execute(() => Promise.reject(new Error('fail'))).catch(() => {});
    cb.reset();
    expect(cb.getState()).toBe('closed');
  });
});
