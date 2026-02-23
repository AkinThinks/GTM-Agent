export type UserToolCategory =
  | 'design'
  | 'documents'
  | 'spreadsheets'
  | 'cms'
  | 'social_scheduler'
  | 'email_marketing'
  | 'crm'
  | 'analytics'
  | 'ads'
  | 'payments'
  | 'video'
  | 'project_management'
  | 'accounting'
  | 'calendar'
  | 'communication'
  | 'storage'
  | 'automation'
  | 'ai_tools'
  | 'other';

export type AccessStatus = 'active' | 'credentials_needed' | 'not_logged_in' | 'agent_struggling';

export type AgentProficiency = 'expert' | 'comfortable' | 'learning' | 'struggling';

export type UsageFrequency = 'daily' | 'weekly' | 'monthly' | 'rarely';

export type ToolAddedBy = 'user_mentioned' | 'agent_discovered' | 'onboarding' | 'marketplace_setup';

export const TOOL_CATEGORIES: UserToolCategory[] = [
  'design', 'documents', 'spreadsheets', 'cms', 'social_scheduler', 'email_marketing',
  'crm', 'analytics', 'ads', 'payments', 'video', 'project_management', 'accounting',
  'calendar', 'communication', 'storage', 'automation', 'ai_tools', 'other',
];

export const PROFICIENCY_LEVELS: AgentProficiency[] = ['struggling', 'learning', 'comfortable', 'expert'];

export interface UserTool {
  id: string;
  tenantId: string;
  toolName: string;
  toolUrl: string | null;
  toolCategory: UserToolCategory;
  accessStatus: AccessStatus;
  agentProficiency: AgentProficiency;
  usageFrequency: UsageFrequency | null;
  addedBy: ToolAddedBy | null;
  notes: string | null;
  firstUsedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
