import type { AgentStateType } from '../state.js';

export function afterToolRouter(state: AgentStateType): string {
  if (state.approvalRequired && !state.approvalGranted) {
    return 'human_approval';
  }
  return 'executor';
}

export function afterReviewer(state: AgentStateType): string {
  switch (state.reviewDecision) {
    case 'continue':
      return 'tool_router';
    case 'replan':
      return 'planner';
    case 'done':
      return 'reporter';
    case 'needs_approval':
      return 'human_approval';
    case 'error':
      return 'reporter';
    default:
      return 'reporter';
  }
}

export function afterHumanApproval(state: AgentStateType): string {
  if (state.approvalGranted) {
    return 'executor';
  }
  // Approval denied — skip this step and go to reviewer
  return 'reviewer';
}
