/* ─── Webhook Types ─── */

export type WebhookDirection = 'inbound' | 'outbound';
export type WebhookEventStatus = 'received' | 'processing' | 'processed' | 'failed' | 'skipped';

export type WebhookActionType = 'trigger_agent' | 'run_playbook' | 'update_contact' | 'forward_webhook' | 'custom_script';

export interface WebhookAction {
  type: WebhookActionType;
  config: Record<string, unknown>;
}

export interface WebhookEndpoint {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  slug: string;
  isActive: boolean;
  source: string | null;
  eventFilters: string[] | null;
  actions: WebhookAction[] | null;
  totalReceived: number;
  totalProcessed: number;
  totalFailed: number;
  lastReceivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookEvent {
  id: string;
  tenantId: string;
  endpointId: string | null;
  direction: WebhookDirection;
  eventType: string | null;
  source: string | null;
  body: unknown;
  signatureValid: boolean | null;
  status: WebhookEventStatus;
  processingError: string | null;
  responseStatus: number | null;
  processingDurationMs: number | null;
  targetUrl: string | null;
  retryCount: number;
  createdAt: Date;
}

export interface WebhookSubscription {
  id: string;
  tenantId: string;
  name: string;
  targetUrl: string;
  eventTypes: string[];
  isActive: boolean;
  headers: Record<string, string> | null;
  totalSent: number;
  totalFailed: number;
  lastSentAt: Date | null;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Internal event types that can trigger outbound webhooks */
export const WEBHOOK_EVENT_TYPES = [
  'agent_run.started',
  'agent_run.completed',
  'agent_run.failed',
  'agent_run.approval_needed',
  'contact.created',
  'contact.updated',
  'contact.enriched',
  'campaign.started',
  'campaign.paused',
  'campaign.completed',
  'campaign.email_sent',
  'campaign.email_opened',
  'campaign.email_replied',
  'connector.connected',
  'connector.error',
  'playbook.started',
  'playbook.completed',
  'webhook.received',
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];
