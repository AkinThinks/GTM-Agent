export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptime: number;
  checks: Record<string, HealthCheck>;
}

export interface HealthCheck {
  status: 'pass' | 'fail' | 'warn';
  responseTime?: number;
  message?: string;
}

export type HealthChecker = () => Promise<HealthCheck>;

const startTime = Date.now();

/**
 * Run all health checks and aggregate status.
 */
export async function getHealthStatus(
  checks: Record<string, HealthChecker>,
  version: string = '0.0.1',
): Promise<HealthStatus> {
  const results: Record<string, HealthCheck> = {};
  let overall: HealthStatus['status'] = 'healthy';

  for (const [name, checker] of Object.entries(checks)) {
    const start = Date.now();
    try {
      const result = await checker();
      results[name] = { ...result, responseTime: Date.now() - start };
      if (result.status === 'fail') overall = 'unhealthy';
      else if (result.status === 'warn' && overall === 'healthy') overall = 'degraded';
    } catch (error) {
      results[name] = {
        status: 'fail',
        responseTime: Date.now() - start,
        message: error instanceof Error ? error.message : String(error),
      };
      overall = 'unhealthy';
    }
  }

  return {
    status: overall,
    version,
    uptime: Math.floor((Date.now() - startTime) / 1000),
    checks: results,
  };
}

/**
 * Health check for PostgreSQL via query.
 */
export function createDbHealthCheck(queryFn: () => Promise<unknown>): HealthChecker {
  return async () => {
    await queryFn();
    return { status: 'pass' };
  };
}

/**
 * Health check for Redis via ping.
 */
export function createRedisHealthCheck(pingFn: () => Promise<string>): HealthChecker {
  return async () => {
    const result = await pingFn();
    return result === 'PONG' ? { status: 'pass' } : { status: 'fail', message: `Got: ${result}` };
  };
}
