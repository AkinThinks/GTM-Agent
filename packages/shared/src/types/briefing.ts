export interface BriefingHighlight {
  type: 'win' | 'risk' | 'opportunity';
  text: string;
  metric?: string;
  action?: string;
}

export interface BriefingMetrics {
  meetingsBooked: number;
  repliesReceived: number;
  emailsSent: number;
  contactsEngaged: number;
  contentPerformance?: string;
}

export interface BriefingContent {
  narrative: string;
  metrics: BriefingMetrics;
  highlights: BriefingHighlight[];
}

export type BriefingDeliveryStatus = 'pending' | 'delivered' | 'failed';

export interface Briefing {
  id: string;
  tenantId: string;
  date: string;
  content: BriefingContent;
  deliveryStatus: BriefingDeliveryStatus;
  deliveredVia: string | null;
  deliveredAt: Date | null;
  generatedAt: Date;
  createdAt: Date;
}
