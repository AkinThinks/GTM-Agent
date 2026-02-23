import { createLogger } from '@gtm/shared';
import type { AgentStateType } from '../state.js';

const logger = createLogger('tool-router-node');

export async function toolRouterNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { plan, currentStepIndex } = state;

  if (!plan || currentStepIndex >= plan.steps.length) {
    logger.info({ runId: state.runId }, 'No more steps to route');
    return { reviewDecision: 'done' };
  }

  const step = plan.steps[currentStepIndex]!;
  logger.info(
    { runId: state.runId, stepIndex: currentStepIndex, stepId: step.id, toolId: step.toolId },
    'Routing step to tool',
  );

  if (!step.toolId || !step.action) {
    logger.info({ stepId: step.id }, 'Step has no tool — reasoning step, skipping to reviewer');
    return {
      currentToolAction: null,
      approvalRequired: false,
    };
  }

  let resolvedInput = step.input ?? {};

  // Resolve template references like {{step_1.result.field}}
  const inputStr = JSON.stringify(resolvedInput);
  const resolved = inputStr.replace(/\{\{(step_\w+)\.result\.(\w+)\}\}/g, (_match, stepRef: string, field: string) => {
    const refResult = state.stepResults.find((r) => r.stepId === stepRef);
    if (refResult?.result?.data && typeof refResult.result.data === 'object') {
      const value = (refResult.result.data as Record<string, unknown>)[field];
      return typeof value === 'string' ? value : JSON.stringify(value);
    }
    return '';
  });
  resolvedInput = JSON.parse(resolved) as Record<string, unknown>;

  return {
    currentToolAction: {
      toolId: step.toolId,
      capabilityId: step.action,
      input: resolvedInput,
      mode: 'api',
    },
    approvalRequired: step.requiresApproval,
  };
}
