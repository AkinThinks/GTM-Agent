export const ACTIVITY_TYPES = [
  'email_sent',
  'email_received',
  'linkedin_dm',
  'linkedin_connection',
  'content_published',
  'content_created',
  'competitor_checked',
  'document_created',
  'proposal_sent',
  'social_posted',
  'tool_configured',
  'meeting_scheduled',
  'call_made',
  'research_completed',
  'lead_qualified',
  'form_submitted',
  'file_created',
  'campaign_action',
  'monitoring_check',
  'briefing_generated',
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number] | string;

export interface ActivityLog {
  id: string;
  tenantId: string;
  activityType: string;
  description: string;
  channel: string | null;
  relatedTaskId: string | null;
  relatedContactId: string | null;
  relatedCampaignId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}
