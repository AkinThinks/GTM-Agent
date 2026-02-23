import { createLogger, generateId } from '@gtm/shared';
import { emitAgentEvent } from '../../streaming/event-emitter.js';
import type { AgentPlan } from '@gtm/shared';
import { callLLM } from '../../llm/client.js';
import { SYSTEM_PROMPT, PLANNER_PROMPT } from '../../llm/prompts/system.js';
import type { AgentStateType } from '../state.js';
import { getConfig } from '../../config.js';
import { recall, formatMemoryContext } from '../../memory/index.js';

const logger = createLogger('planner-node');

export async function plannerNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  logger.info({ runId: state.runId, input: state.input }, 'Planning agent run');

  // Retrieve relevant semantic memory context
  let memoryContext = '';
  try {
    const memories = await recall(state.tenantId, state.input, {
      limit: 5,
      minSimilarity: 0.6,
    });
    memoryContext = formatMemoryContext(memories);
    if (memoryContext) {
      logger.info({ runId: state.runId, memoryHits: memories.length }, 'Injected semantic memory context');
    }
  } catch (error) {
    logger.warn({ error }, 'Failed to retrieve semantic memory, continuing without it');
  }

  const toolsContext = state.availableTools
    .map((t) => `- ${t.toolId}: ${t.capabilities.join(', ')}`)
    .join('\n');

  const userMessage = `User request: ${state.input}

Available tools:
${toolsContext}

${memoryContext ? `${memoryContext}\n\n` : ''}${state.conversationHistory.length > 0 ? `Previous conversation context:\n${state.conversationHistory.map((m) => `${m.role}: ${m.content}`).join('\n')}\n` : ''}
Create a detailed execution plan.`;

  const config = getConfig();
  const response = await callLLM(
    [{ role: 'user', content: userMessage }],
    {
      system: `${SYSTEM_PROMPT}\n\n${PLANNER_PROMPT}`,
      model: config.PLANNER_MODEL,
      temperature: 0.3,
      maxTokens: 4096,
    },
  );

  let plan: AgentPlan;
  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in planner response');
    }
    const parsed = JSON.parse(jsonMatch[0]) as { goal: string; reasoning: string; steps: Array<{
      id?: string;
      description: string;
      toolId: string | null;
      action: string | null;
      input: Record<string, unknown> | null;
      requiresApproval?: boolean;
    }> };

    plan = {
      goal: parsed.goal,
      reasoning: parsed.reasoning,
      steps: parsed.steps.map((step, idx) => ({
        id: step.id ?? `step_${idx + 1}`,
        description: step.description,
        toolId: step.toolId,
        action: step.action,
        input: step.input,
        requiresApproval: step.requiresApproval ?? false,
        status: 'pending' as const,
        output: null,
        error: null,
      })),
    };
  } catch (error) {
    logger.error({ error, content: response.content }, 'Failed to parse planner response');
    plan = {
      goal: state.input,
      reasoning: 'Failed to create structured plan, using simple approach',
      steps: [{
        id: generateId(),
        description: state.input,
        toolId: null,
        action: null,
        input: null,
        requiresApproval: false,
        status: 'pending' as const,
        output: null,
        error: null,
      }],
    };
  }

  logger.info({ runId: state.runId, stepCount: plan.steps.length, goal: plan.goal }, 'Plan created');

  emitAgentEvent('plan.created', state.runId, state.tenantId, {
    goal: plan.goal,
    reasoning: plan.reasoning,
    stepCount: plan.steps.length,
    steps: plan.steps.map((s) => ({ id: s.id, description: s.description, toolId: s.toolId })),
  });

  return {
    plan,
    currentStepIndex: 0,
    stepResults: [],
    status: 'executing',
    totalPromptTokens: state.totalPromptTokens + response.promptTokens,
    totalCompletionTokens: state.totalCompletionTokens + response.completionTokens,
    totalCostCents: state.totalCostCents + response.estimatedCostCents,
  };
}
