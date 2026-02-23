import { Annotation } from '@langchain/langgraph';
import type { AgentPlan, AgentPlanStep, AgentRunStatus } from '@gtm/shared';
import type { ToolResult } from '@gtm/tool-integrations';

export const AgentState = Annotation.Root({
  // Input
  input: Annotation<string>,
  tenantId: Annotation<string>,
  userId: Annotation<string | null>,
  runId: Annotation<string>,

  // Available tools context
  availableTools: Annotation<Array<{ toolId: string; capabilities: string[] }>>,

  // Plan
  plan: Annotation<AgentPlan | null>,

  // Execution tracking
  currentStepIndex: Annotation<number>,
  stepResults: Annotation<Array<{ stepId: string; result: ToolResult | null; error: string | null }>>,

  // Current step resolution
  currentToolAction: Annotation<{
    toolId: string;
    capabilityId: string;
    input: Record<string, unknown>;
    mode: string;
  } | null>,

  // Review state
  reviewDecision: Annotation<'continue' | 'replan' | 'done' | 'error' | 'needs_approval' | null>,

  // Approval
  approvalRequired: Annotation<boolean>,
  approvalGranted: Annotation<boolean | null>,

  // Output
  output: Annotation<string | null>,
  status: Annotation<AgentRunStatus>,
  error: Annotation<string | null>,

  // Token tracking
  totalPromptTokens: Annotation<number>,
  totalCompletionTokens: Annotation<number>,
  totalCostCents: Annotation<number>,

  // Conversation history for context
  conversationHistory: Annotation<Array<{ role: 'user' | 'assistant'; content: string }>>,
});

export type AgentStateType = typeof AgentState.State;
