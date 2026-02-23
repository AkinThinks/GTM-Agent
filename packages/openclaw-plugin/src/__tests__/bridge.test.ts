import { describe, it, expect, vi } from 'vitest';
import { z } from 'zod';
import { bridgeCapability, bridgeRegistry, registerToolsWithOpenClaw, toOpenClawContent } from '../bridge.js';
import type { OpenClawPluginApi } from '../bridge.js';
import type { ToolProvider, ToolCapability, ToolAction, ToolResult } from '@gtm/tool-integrations';
import { ToolRegistry } from '@gtm/tool-integrations';

function createMockProvider(overrides?: Partial<ToolProvider>): ToolProvider {
  return {
    id: 'test-provider',
    name: 'Test Provider',
    category: 'crm',
    supportedModes: ['api'],
    initialize: vi.fn().mockResolvedValue(undefined),
    getCapabilities: () => [
      {
        id: 'search',
        name: 'Search',
        description: 'Search for records',
        inputSchema: z.object({
          query: z.string().describe('Search query'),
          limit: z.number().optional().describe('Max results'),
        }),
        outputSchema: z.object({ results: z.array(z.unknown()) }),
        costTier: 'low' as const,
        approvalRequirement: 'none' as const,
      },
      {
        id: 'create',
        name: 'Create Record',
        description: 'Create a new record',
        inputSchema: z.object({
          name: z.string(),
          email: z.string().email(),
        }),
        outputSchema: z.object({ id: z.string() }),
        costTier: 'medium' as const,
        approvalRequirement: 'required' as const,
      },
    ],
    execute: vi.fn().mockResolvedValue({
      success: true,
      data: { results: [{ id: '1', name: 'Test' }] },
      mode: 'api',
      durationMs: 100,
    } satisfies ToolResult),
    healthCheck: vi.fn().mockResolvedValue({ healthy: true, latencyMs: 50 }),
    ...overrides,
  };
}

describe('bridgeCapability', () => {
  it('converts a Zod schema to JSON Schema and creates an OpenClaw tool definition', () => {
    const provider = createMockProvider();
    const capability = provider.getCapabilities()[0]!;

    const bridged = bridgeCapability(provider, capability);

    expect(bridged.definition.name).toBe('test-provider_search');
    expect(bridged.definition.description).toContain('Test Provider');
    expect(bridged.definition.description).toContain('Search for records');
    expect(bridged.definition.meta.providerId).toBe('test-provider');
    expect(bridged.definition.meta.capabilityId).toBe('search');
    expect(bridged.definition.meta.costTier).toBe('low');
    expect(bridged.definition.meta.approvalRequirement).toBe('none');

    // JSON Schema should have the expected structure
    const params = bridged.definition.parameters;
    expect(params).toBeDefined();
  });

  it('preserves approval requirement metadata', () => {
    const provider = createMockProvider();
    const capability = provider.getCapabilities()[1]!;

    const bridged = bridgeCapability(provider, capability);

    expect(bridged.definition.meta.approvalRequirement).toBe('required');
    expect(bridged.definition.meta.costTier).toBe('medium');
  });

  it('creates an execute function that calls the provider', async () => {
    const provider = createMockProvider();
    const capability = provider.getCapabilities()[0]!;

    const bridged = bridgeCapability(provider, capability);
    const result = await bridged.execute({ query: 'test' }, 'tenant-1');

    expect(provider.execute).toHaveBeenCalledWith({
      toolId: 'test-provider',
      capabilityId: 'search',
      input: { query: 'test' },
      tenantId: 'tenant-1',
    });
    expect(result).toEqual({ results: [{ id: '1', name: 'Test' }] });
  });

  it('throws when tool execution fails', async () => {
    const provider = createMockProvider({
      execute: vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'API rate limited',
        mode: 'api',
        durationMs: 50,
      } satisfies ToolResult),
    });
    const capability = provider.getCapabilities()[0]!;

    const bridged = bridgeCapability(provider, capability);
    await expect(bridged.execute({ query: 'test' }, 'tenant-1')).rejects.toThrow('API rate limited');
  });
});

describe('toOpenClawContent', () => {
  it('wraps a string in content blocks', () => {
    const result = toOpenClawContent('hello');
    expect(result).toEqual({ content: [{ type: 'text', text: 'hello' }] });
  });

  it('JSON-serializes objects', () => {
    const result = toOpenClawContent({ foo: 'bar' });
    expect(result.content[0]!.text).toContain('"foo"');
    expect(result.content[0]!.text).toContain('"bar"');
  });
});

describe('bridgeRegistry', () => {
  it('bridges all capabilities from all providers', () => {
    const registry = new ToolRegistry();
    registry.register(createMockProvider());
    registry.register(
      createMockProvider({
        id: 'other-provider',
        name: 'Other Provider',
        getCapabilities: () => [
          {
            id: 'lookup',
            name: 'Lookup',
            description: 'Lookup records',
            inputSchema: z.object({ id: z.string() }),
            outputSchema: z.object({ found: z.boolean() }),
            costTier: 'free' as const,
            approvalRequirement: 'none' as const,
          },
        ],
      }),
    );

    const tools = bridgeRegistry(registry);

    // test-provider has 2 capabilities, other-provider has 1
    expect(tools.size).toBe(3);
    expect(tools.has('test-provider_search')).toBe(true);
    expect(tools.has('test-provider_create')).toBe(true);
    expect(tools.has('other-provider_lookup')).toBe(true);
  });
});

describe('registerToolsWithOpenClaw', () => {
  it('calls api.registerTool for each bridged tool with OpenClaw execute(_id, params) signature', () => {
    const registry = new ToolRegistry();
    registry.register(createMockProvider());

    const tools = bridgeRegistry(registry);

    const mockApi: OpenClawPluginApi = {
      registerTool: vi.fn(),
    };

    registerToolsWithOpenClaw(mockApi, tools, 'tenant-1');

    expect(mockApi.registerTool).toHaveBeenCalledTimes(2);

    const firstCall = (mockApi.registerTool as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(firstCall.name).toBe('test-provider_search');
    expect(firstCall.description).toContain('Search for records');
    expect(typeof firstCall.execute).toBe('function');
  });

  it('execute returns OpenClaw content format', async () => {
    const registry = new ToolRegistry();
    registry.register(createMockProvider());

    const tools = bridgeRegistry(registry);
    const mockApi: OpenClawPluginApi = { registerTool: vi.fn() };
    registerToolsWithOpenClaw(mockApi, tools, 'tenant-1');

    const registered = (mockApi.registerTool as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    const result = await registered.execute('invocation-123', { query: 'test' });

    expect(result).toHaveProperty('content');
    expect(result.content[0]).toHaveProperty('type', 'text');
    expect(result.content[0].text).toContain('results');
  });
});
