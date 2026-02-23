'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Inbox } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Select, Skeleton, EmptyState } from '@/components/ui';
import { MetricsStrip } from '@/components/inbound/metrics-strip';

const TIER_OPTIONS = [
  { value: '', label: 'All Tiers' },
  { value: 'hot', label: 'Hot' },
  { value: 'warm', label: 'Warm' },
  { value: 'cold', label: 'Cold' },
  { value: 'unqualified', label: 'Unqualified' },
];

const SOURCE_OPTIONS = [
  { value: '', label: 'All Sources' },
  { value: 'webhook', label: 'Webhook' },
  { value: 'snippet', label: 'Snippet' },
  { value: 'manual', label: 'Manual' },
];

function getTierBadgeVariant(tier: string): 'error' | 'warning' | 'info' | 'default' {
  switch (tier) {
    case 'hot': return 'error';
    case 'warm': return 'warning';
    case 'cold': return 'info';
    default: return 'default';
  }
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function InboundLeadsPage() {
  const router = useRouter();
  const [tierFilter, setTierFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

  const metricsQuery = trpc.inboundLeads.getMetrics.useQuery();
  const leadsQuery = trpc.inboundLeads.list.useQuery({
    limit: 50,
    offset: 0,
    qualificationTier: tierFilter || undefined,
    source: sourceFilter || undefined,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Inbound Leads</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Capture, qualify, and respond to incoming leads
        </p>
      </div>

      {/* Metrics Strip */}
      {metricsQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-3 w-32" />
            </Card>
          ))}
        </div>
      ) : metricsQuery.data ? (
        <MetricsStrip metrics={metricsQuery.data} />
      ) : null}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-48">
          <Select
            label="Qualification Tier"
            value={tierFilter}
            onChange={setTierFilter}
            options={TIER_OPTIONS}
          />
        </div>
        <div className="w-48">
          <Select
            label="Source"
            value={sourceFilter}
            onChange={setSourceFilter}
            options={SOURCE_OPTIONS}
          />
        </div>
        {(tierFilter || sourceFilter) && (
          <button
            onClick={() => {
              setTierFilter('');
              setSourceFilter('');
            }}
            className="text-xs text-[var(--primary)] hover:underline cursor-pointer pb-2.5"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Leads Table */}
      <Card padding="sm">
        {leadsQuery.isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : !leadsQuery.data?.leads.length ? (
          <EmptyState
            icon={<Inbox size={28} />}
            title="No inbound leads yet"
            description="Leads will appear here once they're captured via webhooks, your tracking snippet, or manual entry."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">Name</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">Email</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">Company</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">Source</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">ICP Score</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">Tier</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody>
                {leadsQuery.data.leads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => router.push(`/dashboard/inbound/${lead.id}`)}
                    className="border-b border-white/[0.04] hover:bg-white/[0.03] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-[var(--foreground)]">
                      {lead.name || '--'}
                    </td>
                    <td className="py-3 px-4 text-[var(--muted)]">
                      {lead.email || '--'}
                    </td>
                    <td className="py-3 px-4 text-[var(--muted)]">
                      {lead.company || '--'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="info">{lead.source}</Badge>
                    </td>
                    <td className="py-3 px-4 text-[var(--muted)]">
                      {lead.icpScore !== null ? lead.icpScore : '--'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={getTierBadgeVariant(lead.qualificationTier)}>
                        {lead.qualificationTier}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-[var(--muted)] text-xs">
                      {formatDate(lead.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Results count */}
        {leadsQuery.data && leadsQuery.data.total > 0 && (
          <div className="px-4 py-3 border-t border-white/[0.06] text-xs text-[var(--muted)]">
            Showing {leadsQuery.data.leads.length} of {leadsQuery.data.total} leads
          </div>
        )}
      </Card>
    </div>
  );
}
