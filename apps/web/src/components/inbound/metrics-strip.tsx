'use client';

import { StatCard } from '@/components/ui';

interface MetricsData {
  totalLeads: number;
  byTier: Record<string, number>;
  avgResponseTimeSeconds: number | null;
  bySource: Record<string, number>;
}

interface MetricsStripProps {
  metrics: MetricsData;
}

function formatResponseTime(seconds: number | null): string {
  if (seconds === null || seconds === 0) return '--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function computeConversionRate(metrics: MetricsData): string {
  if (metrics.totalLeads === 0) return '0%';
  const hotCount = metrics.byTier['hot'] ?? 0;
  const warmCount = metrics.byTier['warm'] ?? 0;
  const qualified = hotCount + warmCount;
  const rate = Math.round((qualified / metrics.totalLeads) * 100);
  return `${rate}%`;
}

export function MetricsStrip({ metrics }: MetricsStripProps) {
  const hotLeads = metrics.byTier['hot'] ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Total Leads"
        value={metrics.totalLeads}
        sub="All inbound leads captured"
      />
      <StatCard
        label="Hot Leads"
        value={hotLeads}
        sub="High-priority qualification"
        trend={hotLeads > 0 ? 'up' : undefined}
      />
      <StatCard
        label="Avg Response Time"
        value={formatResponseTime(metrics.avgResponseTimeSeconds)}
        sub="Time to first response"
      />
      <StatCard
        label="Conversion Rate"
        value={computeConversionRate(metrics)}
        sub="Hot + Warm / Total"
      />
    </div>
  );
}
