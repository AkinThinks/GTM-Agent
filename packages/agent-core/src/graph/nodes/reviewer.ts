import { createLogger } from '@gtm/shared';
import { callLLM } from '../../llm/client.js';
import { SYSTEM_PROMPT, REVIEWER_PROMPT } from '../../llm/prompts/system.js';
import type { AgentStateType } from '../state.js';
import { getConfig } from '../../config.js';

const logger = createLogger('reviewer-node');

export async function reviewerNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { plan, currentStepIndex, stepResults } = state;

  if (!plan) {
    return { reviewDecision: 'error', error: 'No plan to review' };
  }

  // If we've finished all steps, we're done
  if (currentStepIndex >= plan.steps.length - 1) {
    const allSucceeded = stepResults.every((r) => r.error === null || r.result?.success);
    if (allSucceeded) {
      logger.info({ runId: state.runId }, 'All steps completed successfully');
      return { reviewDecision: 'done' };
    }
  }

  const latestResult = stepResults[stepResults.length - 1];
  if (!latestResult) {
    return { reviewDecision: 'continue', currentStepIndex: currentStepIndex + 1 };
  }

  const currentStep = plan.steps[currentStepIndex]!;

  const reviewContext = `Plan goal: ${plan.goal}

Current step (${currentStepIndex + 1}/${plan.steps.length}):
- Description: ${currentStep.description}
- Tool: ${currentStep.toolId ?? 'none'}
- Action: ${currentStep.action ?? 'none'}

Result:
- Success: ${latestResult.result?.success ?? 'N/A'}
- Data: ${JSON.stringify(latestResult.result?.data ?? null, null, 2)?.slice(0, 2000)}
- Error: ${latestResult.error ?? 'none'}

Remaining steps: ${plan.steps.slice(currentStepIndex + 1).map((s) => s.description).join(', ') || 'none'}`;

  const config = getConfig();
  const response = await callLLM(
    [{ role: 'user', content: reviewContext }],
    {
      system: `${SYSTEM_PROMPT}\n\n${REVIEWER_PROMPT}`,
      model: config.REVIEWER_MODEL,
      temperature: 0.2,
      maxTokens: 1024,
    },
  );

  let decision: 'continue' | 'replan' | 'done' | 'error' | 'needs_approval' = 'continue';
  try {
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as { decision: string };
      decision = parsed.decision as typeof decision;
    }
  } catch {
    logger.warn('Failed to parse reviewer response, defaulting to continue');
  }

  // If step failed, mark as error unless reviewer says otherwise
  if (latestResult.error && decision === 'continue') {
    decision = 'error';
  }

  logger.info(
    { runId: state.runId, stepIndex: currentStepIndex, decision },
    'Review decision',
  );

  return {
    reviewDecision: decision,
    currentStepIndex: decision === 'continue' ? currentStepIndex + 1 : currentStepIndex,
    totalPromptTokens: state.totalPromptTokens + response.promptTokens,
    totalCompletionTokens: state.totalCompletionTokens + response.completionTokens,
    totalCostCents: state.totalCostCents + response.estimatedCostCents,
  };
}
