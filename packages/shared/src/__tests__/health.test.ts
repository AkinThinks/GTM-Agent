import { describe, it, expect } from 'vitest';
import { getHealthStatus } from '../health.js';
import type { HealthChecker } from '../health.js';

describe('getHealthStatus', () => {
  it('returns healthy when all checks pass', async () => {
    const checks: Record<string, HealthChecker> = {
      db: async () => ({ status: 'pass' }),
      redis: async () => ({ status: 'pass' }),
    };

    const status = await getHealthStatus(checks, '1.0.0');
    expect(status.status).toBe('healthy');
    expect(status.version).toBe('1.0.0');
    expect(status.checks.db.status).toBe('pass');
    expect(status.checks.redis.status).toBe('pass');
    expect(status.uptime).toBeGreaterThanOrEqual(0);
  });

  it('returns degraded when a check warns', async () => {
    const checks: Record<string, HealthChecker> = {
      db: async () => ({ status: 'pass' }),
      cache: async () => ({ status: 'warn', message: 'High latency' }),
    };

    const status = await getHealthStatus(checks);
    expect(status.status).toBe('degraded');
  });

  it('returns unhealthy when a check fails', async () => {
    const checks: Record<string, HealthChecker> = {
      db: async () => ({ status: 'fail', message: 'Connection refused' }),
      redis: async () => ({ status: 'pass' }),
    };

    const status = await getHealthStatus(checks);
    expect(status.status).toBe('unhealthy');
  });

  it('catches thrown errors and marks as fail', async () => {
    const checks: Record<string, HealthChecker> = {
      db: async () => { throw new Error('timeout'); },
    };

    const status = await getHealthStatus(checks);
    expect(status.status).toBe('unhealthy');
    expect(status.checks.db.status).toBe('fail');
    expect(status.checks.db.message).toBe('timeout');
  });

  it('includes response time', async () => {
    const checks: Record<string, HealthChecker> = {
      db: async () => {
        await new Promise((r) => setTimeout(r, 10));
        return { status: 'pass' };
      },
    };

    const status = await getHealthStatus(checks);
    expect(status.checks.db.responseTime).toBeGreaterThanOrEqual(0);
  });
});
