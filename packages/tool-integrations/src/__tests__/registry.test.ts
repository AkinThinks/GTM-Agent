import { describe, it, expect, beforeEach } from 'vitest';
import { z } from 'zod';
import { ToolRegistry } from '../registry.js';
import type { ToolProvider, ToolProviderConfig, ToolCapability, ToolAction, ToolResult, HealthCheckResult } from '../types.js';

class MockProvider implements ToolProvider {
  id: string;
  name: string;
  category: 'crm' | 'enrichment' | 'email';
  supportedModes: ('api' | 'browser' | 'built-in')[] = ['api'];

  constructor(id: string, name: string, category: 'crm' | 'enrichment' | 'email') {
    this.id = id;
    this.name = name;
    this.category = category;
  }

  async initialize(_config: ToolProviderConfig): Promise<void> {}

  getCapabilities(): ToolCapability[] {
    return [{
      id: 'test_action',
      name: 'Test Action',
      description: 'A test capability',
      inputSchema: z.object({ query: z.string() }),
      outputSchema: z.object({ result: z.string() }),
      costTier: 'low',
      approvalRequirement: 'none',
    }];
  }

  async execute(_action: ToolAction): Promise<ToolResult> {
    return { success: true, data: { result: 'ok' }, mode: 'api', durationMs: 10 };
  }

  async healthCheck(): Promise<HealthCheckResult> {
    return { healthy: true, latencyMs: 5 };
  }
}

describe('ToolRegistry', () => {
  let registry: ToolRegistry;

  beforeEach(() => {
    registry = new ToolRegistry();
  });

  it('registers and retrieves a provider', () => {
    const provider = new MockProvider('test', 'Test', 'crm');
    registry.register(provider);

    expect(registry.has('test')).toBe(true);
    expect(registry.get('test')).toBe(provider);
  });

  it('throws on get of unregistered provider', () => {
    expect(() => registry.get('nonexistent')).toThrow();
  });

  it('filters providers by category', () => {
    registry.register(new MockProvider('crm1', 'CRM 1', 'crm'));
    registry.register(new MockProvider('crm2', 'CRM 2', 'crm'));
    registry.register(new MockProvider('email1', 'Email', 'email'));

    expect(registry.getByCategory('crm')).toHaveLength(2);
    expect(registry.getByCategory('email')).toHaveLength(1);
    expect(registry.getByCategory('enrichment')).toHaveLength(0);
  });

  it('returns all capabilities', () => {
    registry.register(new MockProvider('a', 'A', 'crm'));
    registry.register(new MockProvider('b', 'B', 'email'));

    const caps = registry.getAllCapabilities();
    expect(caps).toHaveLength(2);
    expect(caps[0]!.toolId).toBe('a');
    expect(caps[1]!.toolId).toBe('b');
  });

  it('filters capabilities by connected tools', () => {
    registry.register(new MockProvider('a', 'A', 'crm'));
    registry.register(new MockProvider('b', 'B', 'email'));

    const caps = registry.getCapabilitiesForTenant(['a']);
    expect(caps).toHaveLength(1);
    expect(caps[0]!.toolId).toBe('a');
  });

  it('unregisters a provider', () => {
    registry.register(new MockProvider('test', 'Test', 'crm'));
    expect(registry.has('test')).toBe(true);

    registry.unregister('test');
    expect(registry.has('test')).toBe(false);
  });
});
