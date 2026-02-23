import { describe, it, expect, beforeEach } from 'vitest';
import { z } from 'zod';
import { ToolRegistry } from '../registry.js';
import { ToolRouter } from '../router.js';
import type { ToolProvider, ToolProviderConfig, ToolCapability, ToolAction, ToolResult, HealthCheckResult } from '../types.js';

class MockProvider implements ToolProvider {
  id = 'mock-tool';
  name = 'Mock Tool';
  category = 'crm' as const;
  supportedModes: ('api' | 'browser' | 'built-in')[] = ['api', 'built-in'];
  lastExecutedAction: ToolAction | null = null;

  async initialize(_config: ToolProviderConfig): Promise<void> {}

  getCapabilities(): ToolCapability[] {
    return [{
      id: 'search',
      name: 'Search',
      description: 'Search records',
      inputSchema: z.object({ query: z.string() }),
      outputSchema: z.object({ results: z.array(z.unknown()) }),
      costTier: 'low',
      approvalRequirement: 'none',
    }];
  }

  async execute(action: ToolAction): Promise<ToolResult> {
    this.lastExecutedAction = action;
    return {
      success: true,
      data: { results: [{ id: '1', name: 'Test' }] },
      mode: action.preferredMode ?? 'api',
      durationMs: 50,
    };
  }

  async healthCheck(): Promise<HealthCheckResult> {
    return { healthy: true, latencyMs: 10 };
  }
}

describe('ToolRouter', () => {
  let registry: ToolRegistry;
  let router: ToolRouter;
  let provider: MockProvider;

  beforeEach(() => {
    registry = new ToolRegistry();
    provider = new MockProvider();
    registry.register(provider);
    router = new ToolRouter(registry);
  });

  it('resolves route with API priority', () => {
    const decision = router.resolveRoute({
      toolId: 'mock-tool',
      capabilityId: 'search',
      input: { query: 'test' },
      tenantId: 'tenant-1',
    });

    expect(decision.mode).toBe('api');
    expect(decision.toolId).toBe('mock-tool');
  });

  it('respects preferred mode', () => {
    const decision = router.resolveRoute({
      toolId: 'mock-tool',
      capabilityId: 'search',
      input: { query: 'test' },
      preferredMode: 'built-in',
      tenantId: 'tenant-1',
    });

    expect(decision.mode).toBe('built-in');
  });

  it('routes and executes successfully', async () => {
    const result = await router.route({
      toolId: 'mock-tool',
      capabilityId: 'search',
      input: { query: 'Acme' },
      tenantId: 'tenant-1',
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ results: [{ id: '1', name: 'Test' }] });
  });

  it('throws for unknown tool', () => {
    expect(() =>
      router.resolveRoute({
        toolId: 'nonexistent',
        capabilityId: 'search',
        input: {},
        tenantId: 'tenant-1',
      }),
    ).toThrow();
  });

  it('throws for unknown capability', () => {
    expect(() =>
      router.resolveRoute({
        toolId: 'mock-tool',
        capabilityId: 'nonexistent',
        input: {},
        tenantId: 'tenant-1',
      }),
    ).toThrow();
  });
});
