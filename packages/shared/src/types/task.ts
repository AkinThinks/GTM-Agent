export type TaskType =
  | 'research'
  | 'content'
  | 'outreach'
  | 'analysis'
  | 'setup'
  | 'monitoring'
  | 'creative'
  | 'admin'
  | 'other';

export type TaskStatus =
  | 'queued'
  | 'in_progress'
  | 'waiting_approval'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

export type TaskSource = 'user_request' | 'agent_initiative' | 'scheduled' | 'skill_trigger';

export const TASK_TYPES: TaskType[] = [
  'research', 'content', 'outreach', 'analysis', 'setup', 'monitoring', 'creative', 'admin', 'other',
];

export const TASK_STATUSES: TaskStatus[] = [
  'queued', 'in_progress', 'waiting_approval', 'completed', 'failed', 'cancelled',
];

export const TASK_PRIORITIES: TaskPriority[] = ['low', 'normal', 'high', 'urgent'];

export interface Task {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  source: TaskSource;
  result: Record<string, unknown> | null;
  resultSummary: string | null;
  deliverables: Record<string, unknown>[] | null;
  relatedContactId: string | null;
  relatedCampaignId: string | null;
  requiresApproval: boolean;
  approvedAt: string | null;
  approvedBy: string | null;
  startedAt: string | null;
  completedAt: string | null;
  estimatedDurationMinutes: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskUpdate {
  id: string;
  taskId: string;
  tenantId: string;
  updateText: string;
  progressPct: number;
  artifacts: Record<string, unknown>[] | null;
  createdAt: string;
}
