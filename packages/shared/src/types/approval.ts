export type ApprovalType = 'email_send' | 'contact_add' | 'campaign_launch' | 'crm_update' | 'linkedin_message' | 'content_publish';
export type ApprovalStatus = 'pending' | 'approved' | 'denied' | 'expired';
export type ApprovalUrgency = 'low' | 'medium' | 'high';

export interface ApprovalPayload {
  summary: string;
  details: Record<string, unknown>;
  preview?: string;
}

export interface Approval {
  id: string;
  tenantId: string;
  runId: string | null;
  stepId: string | null;
  type: ApprovalType;
  status: ApprovalStatus;
  payload: ApprovalPayload;
  reasoning: string | null;
  urgency: ApprovalUrgency;
  campaignId: string | null;
  respondedBy: string | null;
  respondedAt: Date | null;
  comment: string | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
