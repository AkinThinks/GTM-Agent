import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '../rate-limiter.js';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter({ maxRequests: 5, windowMs: 1000 });
  });

  it('allows requests within limit', () => {
    for (let i = 0; i < 5; i++) {
      const result = limiter.consume('user-1');
      expect(result.allowed).toBe(true);
    }
  });

  it('blocks requests over limit', () => {
    for (let i = 0; i < 5; i++) {
      limiter.consume('user-1');
    }
    const result = limiter.consume('user-1');
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('tracks separate keys independently', () => {
    for (let i = 0; i < 5; i++) {
      limiter.consume('user-1');
    }
    const result = limiter.consume('user-2');
    expect(result.allowed).toBe(true);
  });

  it('returns remaining count', () => {
    const result = limiter.consume('user-1');
    expect(result.remaining).toBe(4);
  });

  it('resets individual keys', () => {
    for (let i = 0; i < 5; i++) {
      limiter.consume('user-1');
    }
    limiter.reset('user-1');
    const result = limiter.consume('user-1');
    expect(result.allowed).toBe(true);
  });

  it('resets all keys', () => {
    limiter.consume('user-1');
    limiter.consume('user-2');
    limiter.resetAll();
    expect(limiter.consume('user-1').remaining).toBe(4);
    expect(limiter.consume('user-2').remaining).toBe(4);
  });
});
