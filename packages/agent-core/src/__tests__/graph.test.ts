import { describe, it, expect, vi, beforeEach } from 'vitest';
import { afterToolRouter, afterReviewer, afterHumanApproval } from '../graph/edges/routing.js';
import type { AgentStateType } from '../graph/state.js';

function makeState(overrides: Partial<AgentStateType> = {}): AgentStateType {
  return {
    input: 'test request',
    tenantId: 'tenant-1',
    userId: null,
    runId: 'run-1',
    availableTools: [],
    plan: null,
    currentStepIndex: 0,
    stepResults: [],
    currentToolAction: null,
    reviewDecision: null,
    approvalRequired: false,
    approvalGranted: null,
    output: null,
    status: 'pending',
    error: null,
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    totalCostCents: 0,
    conversationHistory: [],
    ...overrides,
  };
}

describe('Graph Edge Routing', () => {
  describe('afterToolRouter', () => {
    it('routes to executor when no approval needed', () => {
      const state = makeState({ approvalRequired: false });
      expect(afterToolRouter(state)).toBe('executor');
    });

    it('routes to human_approval when approval required', () => {
      const state = makeState({ approvalRequired: true, approvalGranted: null });
      expect(afterToolRouter(state)).toBe('human_approval');
    });

    it('routes to executor when already approved', () => {
      const state = makeState({ approvalRequired: true, approvalGranted: true });
      expect(afterToolRouter(state)).toBe('executor');
    });
  });

  describe('afterReviewer', () => {
    it('routes to tool_router on continue', () => {
      const state = makeState({ reviewDecision: 'continue' });
      expect(afterReviewer(state)).toBe('tool_router');
    });

    it('routes to planner on replan', () => {
      const state = makeState({ reviewDecision: 'replan' });
      expect(afterReviewer(state)).toBe('planner');
    });

    it('routes to reporter on done', () => {
      const state = makeState({ reviewDecision: 'done' });
      expect(afterReviewer(state)).toBe('reporter');
    });

    it('routes to reporter on error', () => {
      const state = makeState({ reviewDecision: 'error' });
      expect(afterReviewer(state)).toBe('reporter');
    });

    it('routes to human_approval on needs_approval', () => {
      const state = makeState({ reviewDecision: 'needs_approval' });
      expect(afterReviewer(state)).toBe('human_approval');
    });
  });

  describe('afterHumanApproval', () => {
    it('routes to executor when approved', () => {
      const state = makeState({ approvalGranted: true });
      expect(afterHumanApproval(state)).toBe('executor');
    });

    it('routes to reviewer when denied', () => {
      const state = makeState({ approvalGranted: false });
      expect(afterHumanApproval(state)).toBe('reviewer');
    });
  });
});
