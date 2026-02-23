'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Skeleton } from '@/components/ui';
import {
  Eye, MessageSquare, UserPlus, TrendingUp, Globe,
  Zap, AlertTriangle, Users, Star,
} from 'lucide-react';

const SIGNAL_ICONS: Record<string, React.ReactNode> = {
  pricing_page_visit: <Eye size={14} />,
  competitor_mention: <AlertTriangle size={14} />,
  icp_engagement: <Users size={14} />,
  job_posting: <Star size={14} />,
  funding_round: <TrendingUp size={14} />,
  content_engagement: <Globe size={14} />,
  email_reply: <MessageSquare size={14} />,
  meeting_booked: <Zap size={14} />,
  new_contact: <UserPlus size={14} />,
};

export function SignalFeed() {
  const signals = trpc.signals.listRecent.useQuery({ limit: 5, offset: 0 });

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
          Recent Signals
        </h3>
        {/* Link would go to a dedicated signals page in the future */}
        <span className="text-xs text-[var(--muted)]">
          {signals.data?.total ?? 0} total
        </span>
      </div>

      {signals.isLoading ? (
        <Card>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        </Card>
      ) : (signals.data?.items ?? []).length === 0 ? (
        <Card padding="sm">
          <p className="text-xs text-[var(--muted)] text-center py-4">
            No signals detected yet. Signals appear when your agent detects buying intent, engagement, or important events.
          </p>
        </Card>
      ) : (
        <Card padding="sm">
          <div className="space-y-3">
            {(signals.data?.items ?? []).map((signal) => {
              const data = signal.data as Record<string, unknown> | null;

              return (
                <div key={signal.id} className="flex items-start gap-3 py-1">
                  <div className="w-7 h-7 rounded-full bg-[var(--primary)]/10 flex items-center justify-center shrink-0 text-[var(--primary)]">
                    {SIGNAL_ICONS[signal.type] ?? <Zap size={14} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium capitalize">
                        {signal.type.replace(/_/g, ' ')}
                      </span>
                      {!signal.readAt && (
                        <Badge variant="info">New</Badge>
                      )}
                    </div>
                    {data && (
                      <p className="text-[10px] text-[var(--muted)] mt-0.5 truncate">
                        {(data['description'] as string) ?? (data['summary'] as string) ?? signal.source}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] text-[var(--muted)] shrink-0">
                    {new Date(signal.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
