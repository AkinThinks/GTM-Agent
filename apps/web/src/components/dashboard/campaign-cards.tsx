'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Card, StatusBadge, Skeleton } from '@/components/ui';
import { ChevronRight } from 'lucide-react';

export function CampaignCards() {
  const campaigns = trpc.campaigns.activeWithMetrics.useQuery();

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
          Active Campaigns
        </h3>
        <Link href="/dashboard/campaigns" className="text-xs text-[var(--primary)] hover:underline">
          View all
        </Link>
      </div>

      {campaigns.isLoading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <Card key={i} padding="sm">
              <Skeleton className="h-12 w-full" />
            </Card>
          ))}
        </div>
      ) : (campaigns.data ?? []).length === 0 ? (
        <Card padding="sm">
          <p className="text-xs text-[var(--muted)] text-center py-4">
            No active campaigns. Create one from the Campaigns page.
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {(campaigns.data ?? []).map((campaign) => (
            <Link key={campaign.id} href={`/dashboard/campaigns`}>
              <Card padding="sm" hover className="group">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{campaign.name}</p>
                      <StatusBadge status={campaign.status} />
                    </div>
                    <p className="text-[10px] text-[var(--muted)] mt-0.5">
                      {campaign.type.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <ChevronRight
                    size={14}
                    className="text-[var(--muted)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
