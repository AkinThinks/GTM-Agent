export type AgentRunStatus =
  | 'pending'
  | 'planning'
  | 'executing'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface AgentRun {
  id: string;
  tenantId: string;
  userId: string | null;
  input: string;
  plan: AgentPlan | null;
  output: string | null;
  status: AgentRunStatus;
  error: string | null;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  estimatedCostCents: number;
  checkpointData: Record<string, unknown> | null;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AgentPlan {
  goal: string;
  steps: AgentPlanStep[];
  reasoning: string;
}

export interface AgentPlanStep {
  id: string;
  description: string;
  toolId: string | null;
  action: string | null;
  input: Record<string, unknown> | null;
  requiresApproval: boolean;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';
  output: unknown | null;
  error: string | null;
}

export interface AgentRunStep {
  id: string;
  runId: string;
  stepIndex: number;
  toolId: string;
  action: string;
  mode: 'api' | 'browser' | 'built-in';
  input: Record<string, unknown>;
  output: unknown | null;
  error: string | null;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  durationMs: number | null;
  tokenCount: number;
  createdAt: Date;
}

export interface ConversationMessage {
  id: string;
  tenantId: string;
  runId: string | null;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}
