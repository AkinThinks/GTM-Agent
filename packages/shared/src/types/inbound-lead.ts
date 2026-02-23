export type LeadQualificationTier = 'hot' | 'warm' | 'cold' | 'unqualified';

export type LeadSource = 'webhook' | 'form' | 'snippet' | 'email' | 'social' | 'referral' | 'manual';

export type LeadOutcome = 'new' | 'contacted' | 'qualified' | 'meeting_booked' | 'converted' | 'lost' | 'ignored';

export interface InboundLead {
  id: string;
  tenantId: string;
  source: LeadSource;
  contactId: string | null;
  email: string | null;
  name: string | null;
  company: string | null;
  phone: string | null;
  formData: Record<string, unknown>;
  enrichmentData: Record<string, unknown>;
  icpScore: number | null;
  qualificationTier: LeadQualificationTier;
  responseTimeSeconds: number | null;
  responseContent: string | null;
  outcome: LeadOutcome;
  visitorId: string | null;
  pageViews: Array<{ url: string; title: string; timestamp: string }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface VisitorSession {
  id: string;
  tenantId: string;
  visitorId: string;
  pages: Array<{ url: string; title: string; timestamp: string }>;
  referrer: string | null;
  utm: { source?: string; medium?: string; campaign?: string; term?: string; content?: string };
  firstSeen: Date;
  lastSeen: Date;
  identifiedLeadId: string | null;
}

export interface InboundMetrics {
  totalLeads: number;
  leadsByTier: Record<LeadQualificationTier, number>;
  averageResponseTimeSeconds: number | null;
  conversionRate: number;
  topSources: Array<{ source: LeadSource; count: number }>;
}
