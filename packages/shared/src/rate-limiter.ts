import { createLogger } from './logger.js';

const logger = createLogger('rate-limiter');

export interface RateLimiterConfig {
  /** Max requests per window */
  maxRequests: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

interface TokenBucket {
  tokens: number;
  lastRefill: number;
}

/**
 * In-memory sliding-window rate limiter.
 * For production, replace with Redis-based implementation.
 */
export class RateLimiter {
  private buckets = new Map<string, TokenBucket>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(config: RateLimiterConfig) {
    this.maxRequests = config.maxRequests;
    this.windowMs = config.windowMs;
  }

  /**
   * Check if a request is allowed for the given key.
   * Returns remaining tokens or -1 if rate limited.
   */
  consume(key: string): { allowed: boolean; remaining: number; resetMs: number } {
    const now = Date.now();
    let bucket = this.buckets.get(key);

    if (!bucket) {
      bucket = { tokens: this.maxRequests, lastRefill: now };
      this.buckets.set(key, bucket);
    }

    // Refill tokens based on elapsed time
    const elapsed = now - bucket.lastRefill;
    const refillRate = this.maxRequests / this.windowMs;
    const refill = elapsed * refillRate;
    bucket.tokens = Math.min(this.maxRequests, bucket.tokens + refill);
    bucket.lastRefill = now;

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      return {
        allowed: true,
        remaining: Math.floor(bucket.tokens),
        resetMs: Math.ceil((this.maxRequests - bucket.tokens) / refillRate),
      };
    }

    const resetMs = Math.ceil((1 - bucket.tokens) / refillRate);
    logger.warn({ key, resetMs }, 'Rate limit exceeded');
    return { allowed: false, remaining: 0, resetMs };
  }

  /** Remove stale buckets to prevent memory leaks */
  cleanup(): void {
    const now = Date.now();
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.lastRefill > this.windowMs * 2) {
        this.buckets.delete(key);
      }
    }
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }

  resetAll(): void {
    this.buckets.clear();
  }
}

// Pre-configured limiters for common use cases
export const apiLimiter = new RateLimiter({ maxRequests: 100, windowMs: 60_000 }); // 100/min
export const agentRunLimiter = new RateLimiter({ maxRequests: 10, windowMs: 60_000 }); // 10 runs/min
export const webhookLimiter = new RateLimiter({ maxRequests: 50, windowMs: 60_000 }); // 50/min
