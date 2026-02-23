export type CampaignType = 'outbound_email' | 'inbound_processing' | 'nurture' | 're_engagement';
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface Campaign {
  id: string;
  tenantId: string;
  name: string;
  type: CampaignType;
  status: CampaignStatus;
  config: CampaignConfig;
  temporalWorkflowId: string | null;
  metrics: CampaignMetrics;
  createdAt: Date;
  updatedAt: Date;
}

export interface CampaignConfig {
  targetAudience: string;
  steps: CampaignStepConfig[];
  settings: {
    maxContactsPerDay: number;
    sendingWindow: { start: string; end: string; timezone: string };
    excludeWeekends: boolean;
  };
}

export interface CampaignStepConfig {
  id: string;
  type: 'email' | 'wait' | 'condition' | 'linkedin_message' | 'task';
  config: Record<string, unknown>;
  order: number;
}

export interface CampaignMetrics {
  totalContacts: number;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  replied: number;
  bounced: number;
  unsubscribed: number;
}

// A/B Testing types

export type ExperimentStatus = 'draft' | 'running' | 'completed' | 'stopped';

export interface CampaignExperiment {
  id: string;
  campaignId: string;
  name: string;
  status: ExperimentStatus;
  variants: CampaignVariant[];
  winnerId: string | null;
  confidence: number | null;
  sampleSize: number;
  startedAt: Date;
  completedAt: Date | null;
}

export interface CampaignVariant {
  id: string;
  campaignId: string;
  name: string;
  isControl: boolean;
  trafficPercent: number;
  config: Record<string, unknown>;
  metrics: CampaignVariantMetrics;
}

export interface CampaignVariantMetrics {
  total: number;
  opened: number;
  clicked: number;
  replied: number;
  converted: number;
}
