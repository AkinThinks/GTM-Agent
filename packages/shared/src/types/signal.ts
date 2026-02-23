export type SignalType =
  | 'pricing_page_visit'
  | 'competitor_mention'
  | 'icp_engagement'
  | 'crm_webhook'
  | 'enrichment_trigger'
  | 'intent_signal'
  | 'content_engagement'
  | 'deal_stalled'
  | 'reply_received';

export interface Signal {
  id: string;
  tenantId: string;
  type: SignalType;
  source: string | null;
  data: Record<string, unknown>;
  contactId: string | null;
  actionsTaken: string[];
  readAt: Date | null;
  createdAt: Date;
}
