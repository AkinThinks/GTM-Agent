import { generateId, createLogger } from '@gtm/shared';
import { ToolRegistry, ToolRouter } from '@gtm/tool-integrations';
import { createAgentGraph, setToolRouter } from '@gtm/agent-core';
import type { AgentStateType } from '@gtm/agent-core';
import type { OpenClawPluginApi, OpenClawToolContent } from './bridge.js';
import { toOpenClawContent } from './bridge.js';

const logger = createLogger('orchestrator-tool');

export interface OrchestratorResult {
  output: string;
  status: string;
  stepsExecuted: number;
  tokenUsage: {
    promptTokens: number;
    completionTokens: number;
    costCents: number;
  };
}

/**
 * Creates and registers the `gtm_execute_plan` meta-tool with OpenClaw.
 *
 * This tool wraps the full LangGraph agent graph — planner, tool-router,
 * executor, reviewer, reporter — into a single OpenClaw tool call.
 * OpenClaw's LLM decides when a query is complex enough to warrant
 * multi-step planning vs. calling individual tools directly.
 */
export function registerOrchestratorTool(
  api: OpenClawPluginApi,
  registry: ToolRegistry,
  tenantId: string,
): void {
  // Ensure the ToolRouter is set up for the graph's executor node
  const router = new ToolRouter(registry);
  setToolRouter(router);

  api.registerTool({
    name: 'gtm_execute_plan',
    description:
      'Execute a complex, multi-step GTM workflow. Use this when the request requires ' +
      'planning across multiple tools (e.g., "find contacts at Acme, enrich them, then ' +
      'send a personalized email"). For simple single-tool queries, use the individual ' +
      'tool directly instead.',
    parameters: {
      type: 'object',
      properties: {
        request: {
          type: 'string',
          description: 'The full user request describing the GTM workflow to execute.',
        },
      },
      required: ['request'],
    },
    execute: async (_id: string, params: Record<string, unknown>): Promise<OpenClawToolContent> => {
      const request = params['request'] as string;
      const result = await executeOrchestrator(request, registry, tenantId);
      return toOpenClawContent(result);
    },
  });

  logger.info('Registered gtm_execute_plan orchestrator tool');
}

/**
 * Invokes the full LangGraph agent graph for a given user request.
 */
export async function executeOrchestrator(
  request: string,
  registry: ToolRegistry,
  tenantId: string,
): Promise<OrchestratorResult> {
  const runId = generateId();

  logger.info({ runId, tenantId, requestLength: request.length }, 'Starting orchestrator run');

  const availableTools = registry.getAll().map((provider) => ({
    toolId: provider.id,
    capabilities: provider.getCapabilities().map((c) => `${c.id}: ${c.description}`),
  }));

  const initialState: Partial<AgentStateType> = {
    input: request,
    tenantId,
    userId: null,
    runId,
    availableTools,
    plan: null,
    currentStepIndex: 0,
    stepResults: [],
    currentToolAction: null,
    reviewDecision: null,
    approvalRequired: false,
    approvalGranted: null,
    output: null,
    status: 'planning',
    error: null,
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    totalCostCents: 0,
    conversationHistory: [],
  };

  const graph = createAgentGraph();
  const result = await graph.invoke(initialState);

  const orchestratorResult: OrchestratorResult = {
    output: result.output ?? 'No output generated',
    status: result.status,
    stepsExecuted: result.stepResults?.length ?? 0,
    tokenUsage: {
      promptTokens: result.totalPromptTokens ?? 0,
      completionTokens: result.totalCompletionTokens ?? 0,
      costCents: result.totalCostCents ?? 0,
    },
  };

  logger.info(
    {
      runId,
      status: orchestratorResult.status,
      steps: orchestratorResult.stepsExecuted,
      promptTokens: orchestratorResult.tokenUsage.promptTokens,
    },
    'Orchestrator run completed',
  );

  if (result.error) {
    logger.error({ runId, error: result.error }, 'Orchestrator run had errors');
  }

  return orchestratorResult;
}
