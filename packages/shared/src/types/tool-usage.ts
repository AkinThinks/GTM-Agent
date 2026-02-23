export interface ToolUsageRecord {
  id: string;
  tenantId: string;
  toolName: string;
  actionType: string;
  count: number;
  period: string; // YYYY-MM-DD
  reportedAt: Date;
}

export interface ToolUsageThreshold {
  id: string;
  tenantId: string;
  toolName: string;
  actionType: string;
  maxDaily: number;
  maxWeekly: number;
  warningPercent: number; // default 80
  createdAt: Date;
  updatedAt: Date;
}

export type AlertType = 'threshold_warning' | 'threshold_exceeded' | 'rate_limit_hit' | 'error_spike';

export interface ToolUsageAlert {
  id: string;
  tenantId: string;
  toolName: string;
  actionType: string;
  currentCount: number;
  threshold: number;
  alertType: AlertType;
  recommendedAlternatives: Array<{ listingId: string; name: string; compatibilityScore: number }>;
  dismissedAt: Date | null;
  createdAt: Date;
}

export interface ToolUsageSummary {
  toolName: string;
  todayCount: number;
  weekCount: number;
  dailyLimit: number | null;
  weeklyLimit: number | null;
  utilizationPercent: number;
  hasActiveAlert: boolean;
}
