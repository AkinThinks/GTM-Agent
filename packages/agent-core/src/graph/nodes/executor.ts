import { createLogger } from '@gtm/shared';
import { emitAgentEvent } from '../../streaming/event-emitter.js';
import { ToolRouter, ToolRegistry } from '@gtm/tool-integrations';
import type { ToolAction } from '@gtm/tool-integrations';
import type { AgentStateType } from '../state.js';

const logger = createLogger('executor-node');

let _router: ToolRouter | null = null;

export function setToolRouter(router: ToolRouter): void {
  _router = router;
}

export function getToolRouter(registry?: ToolRegistry): ToolRouter {
  if (!_router && registry) {
    _router = new ToolRouter(registry);
  }
  if (!_router) {
    throw new Error('ToolRouter not initialized. Call setToolRouter() first.');
  }
  return _router;
}

export async function executorNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { plan, currentStepIndex, currentToolAction } = state;

  if (!plan) {
    return {
      error: 'No plan available',
      status: 'failed',
    };
  }

  const step = plan.steps[currentStepIndex]!;

  // If no tool action (reasoning step), just mark as completed
  if (!currentToolAction) {
    logger.info({ stepId: step.id }, 'Reasoning step — no tool execution needed');
    const updatedSteps = [...plan.steps];
    updatedSteps[currentStepIndex] = { ...step, status: 'completed' };

    return {
      plan: { ...plan, steps: updatedSteps },
      stepResults: [
        ...state.stepResults,
        { stepId: step.id, result: null, error: null },
      ],
    };
  }

  logger.info(
    {
      runId: state.runId,
      stepId: step.id,
      toolId: currentToolAction.toolId,
      capability: currentToolAction.capabilityId,
    },
    'Executing tool action',
  );

  emitAgentEvent('step.started', state.runId, state.tenantId, {
    stepId: step.id,
    stepIndex: currentStepIndex,
    description: step.description,
    toolId: currentToolAction.toolId,
    capability: currentToolAction.capabilityId,
  });

  const router = getToolRouter();

  const action: ToolAction = {
    toolId: currentToolAction.toolId,
    capabilityId: currentToolAction.capabilityId,
    input: currentToolAction.input,
    tenantId: state.tenantId,
  };

  const result = await router.route(action);

  const updatedSteps = [...plan.steps];
  updatedSteps[currentStepIndex] = {
    ...step,
    status: result.success ? 'completed' : 'failed',
    output: result.data,
    error: result.error ?? null,
  };

  logger.info(
    { stepId: step.id, success: result.success, durationMs: result.durationMs },
    'Tool execution completed',
  );

  emitAgentEvent(result.success ? 'step.completed' : 'step.failed', state.runId, state.tenantId, {
    stepId: step.id,
    stepIndex: currentStepIndex,
    success: result.success,
    durationMs: result.durationMs,
    data: result.data,
    error: result.error ?? null,
  });

  return {
    plan: { ...plan, steps: updatedSteps },
    stepResults: [
      ...state.stepResults,
      { stepId: step.id, result, error: result.error ?? null },
    ],
  };
}
