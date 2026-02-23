export type WatchType =
  | 'competitor_pricing'
  | 'news_mention'
  | 'job_posting'
  | 'social_mention'
  | 'review_site'
  | 'website_change'
  | 'industry_news';

export type CheckFrequency = 'hourly' | 'daily' | 'weekly';

export type AlertSeverity = 'info' | 'notable' | 'important' | 'urgent';

export type WatchStatus = 'active' | 'paused' | 'completed';

export const WATCH_TYPES: WatchType[] = [
  'competitor_pricing', 'news_mention', 'job_posting', 'social_mention',
  'review_site', 'website_change', 'industry_news',
];

export const CHECK_FREQUENCIES: CheckFrequency[] = ['hourly', 'daily', 'weekly'];

export const ALERT_SEVERITIES: AlertSeverity[] = ['info', 'notable', 'important', 'urgent'];

export interface MonitoringWatch {
  id: string;
  tenantId: string;
  watchType: WatchType;
  targetUrl: string | null;
  targetDescription: string;
  checkFrequency: CheckFrequency;
  lastCheckedAt: string | null;
  alertsCount: number;
  status: WatchStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MonitoringAlert {
  id: string;
  tenantId: string;
  watchId: string;
  alertText: string;
  evidenceUrl: string | null;
  evidenceScreenshot: string | null;
  severity: AlertSeverity;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  createdAt: string;
}
