export type PipelineStage = 'prospect' | 'engaged' | 'replied' | 'meeting' | 'deal';

export const PIPELINE_STAGES: PipelineStage[] = ['prospect', 'engaged', 'replied', 'meeting', 'deal'];

export interface PipelineStageEntry {
  id: string;
  tenantId: string;
  contactId: string;
  stage: PipelineStage;
  enteredAt: Date;
  exitedAt: Date | null;
  campaignId: string | null;
  metadata: Record<string, unknown>;
}

export interface PipelineStageCounts {
  prospect: number;
  engaged: number;
  replied: number;
  meeting: number;
  deal: number;
}
