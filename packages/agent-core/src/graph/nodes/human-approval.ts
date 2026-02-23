import { createLogger } from '@gtm/shared';
import type { AgentStateType } from '../state.js';

const logger = createLogger('human-approval-node');

/**
 * Strategy interface for handling human approval.
 *
 * Implementations:
 * - Default (CLI): returns `awaiting_approval` status and relies on graph interrupt
 * - OpenClaw: sends approval request via messaging channel, waits for response
 * - API: persists checkpoint to DB and waits for webhook callback
 */
export interface ApprovalStrategy {
  requestApproval(state: AgentStateType): Promise<ApprovalResult>;
}

export interface ApprovalResult {
  approved: boolean;
  respondedBy?: string;
  comment?: string;
}

/**
 * Default strategy: sets status to `awaiting_approval` and pauses the graph.
 * The caller (CLI, API) is responsible for collecting the approval and
 * resuming the graph with `approvalGranted` set.
 */
export class InterruptApprovalStrategy implements ApprovalStrategy {
  async requestApproval(_state: AgentStateType): Promise<ApprovalResult> {
    // The graph will be interrupted here. The caller resumes with
    // approvalGranted set to true or false.
    return { approved: false };
  }
}

let _strategy: ApprovalStrategy = new InterruptApprovalStrategy();

/** Set the approval strategy (call before running the graph). */
export function setApprovalStrategy(strategy: ApprovalStrategy): void {
  _strategy = strategy;
}

/** Get the current approval strategy. */
export function getApprovalStrategy(): ApprovalStrategy {
  return _strategy;
}

export async function humanApprovalNode(state: AgentStateType): Promise<Partial<AgentStateType>> {
  const { plan, currentStepIndex, currentToolAction } = state;

  if (!plan || !currentToolAction) {
    return { approvalGranted: true };
  }

  const step = plan.steps[currentStepIndex]!;

  logger.info(
    {
      runId: state.runId,
      stepId: step.id,
      toolId: currentToolAction.toolId,
      action: currentToolAction.capabilityId,
    },
    'Awaiting human approval',
  );

  // If using the default InterruptApprovalStrategy, just set the status
  // and let the graph caller handle the interrupt flow.
  if (_strategy instanceof InterruptApprovalStrategy) {
    return {
      status: 'awaiting_approval',
    };
  }

  // For pluggable strategies (OpenClaw, API), request approval inline.
  const result = await _strategy.requestApproval(state);

  logger.info(
    {
      runId: state.runId,
      approved: result.approved,
      respondedBy: result.respondedBy,
    },
    'Approval result received',
  );

  return {
    approvalGranted: result.approved,
    status: result.approved ? state.status : 'failed',
    error: result.approved ? null : `Approval denied${result.comment ? `: ${result.comment}` : ''}`,
  };
}
