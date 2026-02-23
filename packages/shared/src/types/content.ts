export type ContentStatus = 'draft' | 'pending_review' | 'approved' | 'published' | 'archived';

export type ResearchReportType =
  | 'competitor_analysis'
  | 'market_research'
  | 'prospect_deep_dive'
  | 'industry_overview'
  | 'win_loss_analysis'
  | 'pricing_analysis'
  | 'other';

export const CONTENT_STATUSES: ContentStatus[] = [
  'draft', 'pending_review', 'approved', 'published', 'archived',
];

export const RESEARCH_REPORT_TYPES: ResearchReportType[] = [
  'competitor_analysis', 'market_research', 'prospect_deep_dive',
  'industry_overview', 'win_loss_analysis', 'pricing_analysis', 'other',
];

export interface ContentPiece {
  id: string;
  tenantId: string;
  contentType: string;
  title: string;
  body: string;
  platform: string | null;
  targetAudience: string | null;
  status: ContentStatus;
  publishedUrl: string | null;
  publishedAt: string | null;
  performanceMetrics: Record<string, unknown> | null;
  createdWithTool: string | null;
  sourceFiles: Record<string, unknown>[] | null;
  versions: Record<string, unknown>[] | null;
  relatedTaskId: string | null;
  relatedCampaignId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchReport {
  id: string;
  tenantId: string;
  reportType: ResearchReportType;
  title: string;
  summary: string;
  fullReport: Record<string, unknown> | null;
  sources: Record<string, unknown>[] | null;
  relatedTaskId: string | null;
  relatedContactId: string | null;
  createdAt: string;
  updatedAt: string;
}
