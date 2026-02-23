'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, StatusBadge, EmptyState, Select, Skeleton } from '@/components/ui';
import { Mail } from 'lucide-react';

export default function CampaignsPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const campaigns = trpc.campaigns.list.useQuery({
    limit: 20,
    offset: 0,
    status: statusFilter || undefined,
  });

  const items = campaigns.data?.items ?? [];

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Campaigns</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Campaigns proposed and run by your agent</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-36">
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: '', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'draft', label: 'Draft' },
                { value: 'paused', label: 'Paused' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
          </div>
          <p className="text-xs text-[var(--muted)] italic">Your agent creates and manages campaigns</p>
        </div>
      </div>

      {campaigns.isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Mail size={28} />}
          title="No campaigns yet"
          description="Your agent will propose campaigns once it understands your business and goals."
        />
      ) : (
        <div className="space-y-4">
          {items.map((campaign) => (
            <Card key={campaign.id} hover>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-semibold truncate">{campaign.name}</h3>
                    <StatusBadge status={campaign.status} />
                    <Badge variant="default">{campaign.type.replace(/_/g, ' ')}</Badge>
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    Created {new Date(campaign.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </Card>
          ))}

          {/* Total count */}
          <p className="text-xs text-[var(--muted)] text-center pt-2">
            Showing {items.length} of {campaigns.data?.total ?? 0} campaigns
          </p>
        </div>
      )}

    </div>
  );
}
