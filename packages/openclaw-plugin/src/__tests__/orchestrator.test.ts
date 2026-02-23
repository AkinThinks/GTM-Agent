import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';
import { registerOrchestratorTool } from '../orchestrator-tool.js';
import type { OpenClawPluginApi } from '../bridge.js';
import type { ToolProvider, ToolResult } from '@gtm/tool-integrations';
import { ToolRegistry } from '@gtm/tool-integrations';

// Mock agent-core so we don't need LangGraph in tests
vi.mock('@gtm/agent-core', () => ({
  createAgentGraph: vi.fn(() => ({
    invoke: vi.fn().mockResolvedValue({
      output: 'Found 3 contacts at Acme Corp',
      status: 'completed',
      stepResults: [
        { stepId: 'step-1', result: { success: true, data: { contacts: [] }, mode: 'api', durationMs: 100 }, error: null },
      ],
      totalPromptTokens: 500,
      totalCompletionTokens: 200,
      totalCostCents: 2,
      error: null,
    }),
  })),
  setToolRouter: vi.fn(),
}));

function createMockProvider(): ToolProvider {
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
        inputSchema: z.object({ query: z.string() }),
        outputSchema: z.object({ results: z.array(z.unknown()) }),
        costTier: 'low' as const,
        approvalRequirement: 'none' as const,
      },
    ],
    execute: vi.fn().mockResolvedValue({
      success: true,
      data: { results: [] },
      mode: 'api',
      durationMs: 50,
    } satisfies ToolResult),
    healthCheck: vi.fn().mockResolvedValue({ healthy: true, latencyMs: 30 }),
  };
}

describe('registerOrchestratorTool', () => {
  let mockApi: OpenClawPluginApi;
  let registry: ToolRegistry;

  beforeEach(() => {
    mockApi = {
      registerTool: vi.fn(),
    };
    registry = new ToolRegistry();
    registry.register(createMockProvider());
  });

  it('registers the gtm_execute_plan tool with OpenClaw', () => {
    registerOrchestratorTool(mockApi, registry, 'tenant-1');

    expect(mockApi.registerTool).toHaveBeenCalledTimes(1);

    const registered = (mockApi.registerTool as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(registered.name).toBe('gtm_execute_plan');
    expect(registered.description).toContain('multi-step');
    expect(registered.parameters.properties).toHaveProperty('request');
    expect(registered.parameters.required).toContain('request');
  });

  it('the registered tool invokes the agent graph and returns OpenClaw content format', async () => {
    registerOrchestratorTool(mockApi, registry, 'tenant-1');

    const registered = (mockApi.registerTool as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    const result = await registered.execute('invocation-456', { request: 'Find contacts at Acme' });

    // Should return OpenClaw content format
    expect(result).toHaveProperty('content');
    expect(result.content[0]).toHaveProperty('type', 'text');
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.output).toBe('Found 3 contacts at Acme Corp');
    expect(parsed.status).toBe('completed');
    expect(parsed.stepsExecuted).toBe(1);
  });
});
