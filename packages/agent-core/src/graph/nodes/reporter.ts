import { createLogger } from '@gtm/shared';
import { emitAgentEvent } from '../../streaming/event-emitter.js';
import { callLLM } from '../../llm/client.js';
import { SYSTEM_PROMPT, REPORTER_PROMPT } from '../../llm/prompts/system.js';
import type { AgentStateType } from '../state.js';
import { getConfig } from '../../config.js';

const logger = createLogger('reporter-node');

export async function reporterNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { plan, stepResults, input } = state;

  if (!plan) {
    return {
      output: 'No plan was created.',
      status: 'completed',
    };
  }

  const resultsContext = plan.steps.map((step, idx) => {
    const result = stepResults[idx];
    return `Step ${idx + 1}: ${step.description}
  Tool: ${step.toolId ?? 'none'}
  Status: ${step.status}
  Result: ${JSON.stringify(result?.result?.data ?? 'N/A', null, 2)?.slice(0, 1000)}
  Error: ${result?.error ?? 'none'}`;
  }).join('\n\n');

  const reportContext = `Original request: ${input}

Plan goal: ${plan.goal}

Execution results:
${resultsContext}

Total cost: $${(state.totalCostCents / 100).toFixed(4)}
Total tokens: ${state.totalPromptTokens + state.totalCompletionTokens}`;

  const config = getConfig();
  const response = await callLLM(
    [{ role: 'user', content: reportContext }],
    {
      system: `${SYSTEM_PROMPT}\n\n${REPORTER_PROMPT}`,
      model: config.PLANNER_MODEL,
      temperature: 0.5,
      maxTokens: 2048,
    },
  );

  logger.info({ runId: state.runId }, 'Report generated');

  emitAgentEvent('run.completed', state.runId, state.tenantId, {
    output: response.content,
    stepCount: plan.steps.length,
    completedSteps: stepResults.filter((r) => !r.error).length,
    totalCostCents: state.totalCostCents + response.estimatedCostCents,
    totalTokens: state.totalPromptTokens + state.totalCompletionTokens + response.promptTokens + response.completionTokens,
  });

  return {
    output: response.content,
    status: state.error ? 'failed' : 'completed',
    totalPromptTokens: state.totalPromptTokens + response.promptTokens,
    totalCompletionTokens: state.totalCompletionTokens + response.completionTokens,
    totalCostCents: state.totalCostCents + response.estimatedCostCents,
  };
}
