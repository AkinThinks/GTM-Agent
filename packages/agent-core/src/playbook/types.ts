export type PlaybookStepType =
  | 'search_contacts'
  | 'enrich_contact'
  | 'send_email'
  | 'wait'
  | 'condition'
  | 'update_contact'
  | 'create_task'
  | 'agent_action'
  | 'webhook'
  | 'research_prospect'
  | 'draft_email'
  | 'sync_crm';

export interface PlaybookDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  steps: PlaybookStepDef[];
  requiredIntegrations: string[];
  variables: PlaybookVariable[];
}

export interface PlaybookVariable {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array';
  required: boolean;
  default?: unknown;
  description: string;
}

export interface PlaybookStepDef {
  id: string;
  type: PlaybookStepType;
  name: string;
  config: Record<string, unknown>;
  /** Condition expression (e.g., "{{step_1.result.length}} > 0") */
  condition?: string;
  /** On failure: 'stop' | 'skip' | 'retry' */
  onFailure: 'stop' | 'skip' | 'retry';
  maxRetries?: number;
}

export interface PlaybookExecution {
  id: string;
  playbookId: string;
  tenantId: string;
  status: 'running' | 'completed' | 'failed' | 'paused';
  variables: Record<string, unknown>;
  stepResults: PlaybookStepResult[];
  startedAt: Date;
  completedAt?: Date;
  error?: string;
}

export interface PlaybookStepResult {
  stepId: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  output: unknown;
  error?: string;
  startedAt?: Date;
  completedAt?: Date;
  retryCount: number;
}
