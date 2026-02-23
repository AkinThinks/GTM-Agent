import { createLogger, generateId } from '@gtm/shared';
import { ToolRegistry, ToolRouter, HubSpotProvider, ApolloProvider, EmailSenderProvider } from '@gtm/tool-integrations';
import { createAgentGraph, setToolRouter } from '@gtm/agent-core';
import type { AgentStateType } from '@gtm/agent-core';

const logger = createLogger('temporal-agent-activity');

export interface RunAgentInput {
  request: string;
  tenantId: string;
  userId?: string;
  credentials?: Record<string, Record<string, string>>;
}

export interface RunAgentOutput {
  runId: string;
  output: string;
  status: string;
  stepsExecuted: number;
  promptTokens: number;
  completionTokens: number;
  costCents: number;
  error: string | null;
}

/**
 * Temporal activity: execute a full agent run (plan → execute → review → report).
 */
export async function runAgentActivity(input: RunAgentInput): Promise<RunAgentOutput> {
  const runId = generateId();
  logger.info({ runId, tenantId: input.tenantId }, 'Starting agent activity');

  const registry = new ToolRegistry();
  const hubspot = new HubSpotProvider();
  const apollo = new ApolloProvider();
  const emailSender = new EmailSenderProvider();

  registry.register(hubspot);
  registry.register(apollo);
  registry.register(emailSender);

  // Initialize providers with tenant credentials
  if (input.credentials) {
    for (const [providerId, creds] of Object.entries(input.credentials)) {
      const provider = registry.has(providerId) ? registry.get(providerId) : null;
      if (provider) {
        await provider.initialize({ tenantId: input.tenantId, credentials: creds });
      }
    }
  }

  const router = new ToolRouter(registry);
  setToolRouter(router);

  const availableTools = registry.getAll().map((p) => ({
    toolId: p.id,
    capabilities: p.getCapabilities().map((c) => `${c.id}: ${c.description}`),
  }));

  const initialState: Partial<AgentStateType> = {
    input: input.request,
    tenantId: input.tenantId,
    userId: input.userId ?? null,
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

  logger.info({ runId, status: result.status }, 'Agent activity completed');

  return {
    runId,
    output: result.output ?? 'No output generated',
    status: result.status,
    stepsExecuted: result.stepResults?.length ?? 0,
    promptTokens: result.totalPromptTokens ?? 0,
    completionTokens: result.totalCompletionTokens ?? 0,
    costCents: result.totalCostCents ?? 0,
    error: result.error ?? null,
  };
}
