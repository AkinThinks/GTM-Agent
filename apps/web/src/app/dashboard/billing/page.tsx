'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, SkeletonCard, Skeleton, useToast } from '@/components/ui';
import { ComputeGauge } from '@/components/billing/compute-gauge';
import { CreditCard, Zap, Users, Infinity, Crown } from 'lucide-react';

interface PlanDef {
  id: string;
  name: string;
  price: string;
  priceDetail: string;
  minutesPerDay: string;
  maxSessions: string;
  features: string[];
  highlight?: boolean;
}

const PLANS: PlanDef[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    priceDetail: 'forever',
    minutesPerDay: '30 min/day',
    maxSessions: '1 session',
    features: ['Basic prospecting', 'Manual approvals', 'Community support'],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: '$49',
    priceDetail: '/month',
    minutesPerDay: '2 hr/day',
    maxSessions: '1 session',
    features: ['All channels', 'Email sequences', 'Priority support'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '$149',
    priceDetail: '/month',
    minutesPerDay: '8 hr/day',
    maxSessions: '3 sessions',
    features: ['Advanced analytics', 'Custom playbooks', 'Marketplace access'],
    highlight: true,
  },
  {
    id: 'team',
    name: 'Team',
    price: '$249',
    priceDetail: '/seat/month',
    minutesPerDay: '8 hr/seat/day',
    maxSessions: '3/seat',
    features: ['Team collaboration', 'Role-based access', 'Dedicated CSM'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    priceDetail: '',
    minutesPerDay: 'Unlimited',
    maxSessions: 'Unlimited',
    features: ['SSO / SAML', 'Custom SLA', 'On-prem option', 'Dedicated support'],
  },
];

function formatMinutesShort(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m.toString().padStart(2, '0')}m`;
}

export default function BillingPage() {
  const { toast } = useToast();
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const computeUsage = trpc.computeBilling.getComputeUsage.useQuery();
  const activeSessions = trpc.computeBilling.getActiveSessions.useQuery();
  const computeHistory = trpc.computeBilling.getComputeHistory.useQuery({ limit: 30, offset: 0 });
  const currentPlan = trpc.billing.currentPlan.useQuery();

  const createCheckout = trpc.billing.createCheckout.useMutation({
    onSuccess: (data) => {
      window.open(data.checkoutUrl, '_blank');
    },
    onError: () => {
      toast('error', 'Failed to start checkout');
    },
  });

  const createPortal = trpc.billing.createPortalSession.useMutation({
    onSuccess: (data) => {
      window.open(data.portalUrl, '_blank');
    },
    onError: () => {
      toast('error', 'Failed to open billing portal');
    },
  });

  const usage = computeUsage.data;
  const sessions = activeSessions.data ?? [];
  const history = computeHistory.data?.items ?? [];
  const plan = currentPlan.data;

  // Find the max daily usage for scaling the chart
  const maxDailyMinutes = history.length > 0
    ? Math.max(...history.map((d) => d.totalMinutes ?? 0), 1)
    : 1;

  const isLoading = computeUsage.isLoading || currentPlan.isLoading;

  return (
    <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold">Billing</h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          Manage your compute plan and usage
        </p>
      </div>

      {/* Compute Gauge */}
      {isLoading ? (
        <div className="flex justify-center mb-8">
          <SkeletonCard />
        </div>
      ) : (
        <Card className="mb-8">
          <div className="flex justify-center py-4">
            <ComputeGauge
              usedMinutes={usage?.totalMinutes ?? 0}
              limitMinutes={usage?.limitMinutes ?? 0}
              activeSessions={sessions.length}
            />
          </div>
        </Card>
      )}

      {/* Plan Cards */}
      <h3 className="text-lg font-semibold mb-4">Plans</h3>
      {currentPlan.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {[...Array(5)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {PLANS.map((p) => {
            const isCurrent = p.id === plan?.plan;
            return (
              <Card
                key={p.id}
                className={`flex flex-col ${
                  isCurrent
                    ? 'border-[#14B8A6] ring-1 ring-[#14B8A6]/30'
                    : ''
                }`}
              >
                <div className="flex items-center gap-2 mb-3">
                  {p.id === 'enterprise' ? (
                    <Crown size={16} className="text-amber-400" />
                  ) : (
                    <Zap size={16} className="text-[var(--primary)]" />
                  )}
                  <h4 className="font-semibold text-sm">{p.name}</h4>
                  {isCurrent && (
                    <Badge variant="success" className="ml-auto">
                      Current
                    </Badge>
                  )}
                </div>

                <div className="mb-4">
                  <span className="text-2xl font-bold">{p.price}</span>
                  {p.priceDetail && (
                    <span className="text-sm text-[var(--muted)] ml-1">
                      {p.priceDetail}
                    </span>
                  )}
                </div>

                <div className="text-xs text-[var(--muted)] space-y-1.5 mb-4 flex-1">
                  <div className="flex items-center gap-2">
                    <Zap size={12} className="text-[var(--primary)] shrink-0" />
                    <span>{p.minutesPerDay}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users size={12} className="text-[var(--primary)] shrink-0" />
                    <span>{p.maxSessions}</span>
                  </div>
                  {p.features.map((f) => (
                    <p key={f} className="pl-5">{f}</p>
                  ))}
                </div>

                {isCurrent ? (
                  plan?.plan !== 'free' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => createPortal.mutate()}
                      loading={createPortal.isPending}
                    >
                      Manage Subscription
                    </Button>
                  ) : (
                    <Button variant="secondary" size="sm" className="w-full" disabled>
                      Current Plan
                    </Button>
                  )
                ) : p.id === 'enterprise' ? (
                  <Button variant="outline" size="sm" className="w-full">
                    Contact Sales
                  </Button>
                ) : p.id === 'free' ? (
                  <Button variant="outline" size="sm" className="w-full" disabled>
                    Downgrade
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      createCheckout.mutate({
                        plan: p.id as 'starter' | 'pro' | 'enterprise',
                      })
                    }
                    loading={createCheckout.isPending}
                  >
                    Upgrade
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Daily Usage History */}
      <h3 className="text-lg font-semibold mb-4">Daily Usage History</h3>
      {computeHistory.isLoading ? (
        <Card>
          <Skeleton className="h-40 w-full" />
        </Card>
      ) : history.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-14 h-14 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] mb-4">
              <CreditCard size={24} />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Usage History</h3>
            <p className="text-sm text-[var(--muted)] max-w-md">
              Daily compute usage data will appear here once your agent starts running.
            </p>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="relative">
            {/* Chart */}
            <div className="flex items-end gap-1 h-40 px-2">
              {[...history].reverse().map((day, idx) => {
                const minutes = day.totalMinutes ?? 0;
                const heightPct = maxDailyMinutes > 0
                  ? Math.max(2, (minutes / maxDailyMinutes) * 100)
                  : 2;

                const pct = day.limitMinutes && day.limitMinutes > 0
                  ? (minutes / day.limitMinutes) * 100
                  : 0;
                const barColor =
                  pct > 95 ? '#ef4444' : pct > 80 ? '#f59e0b' : '#14B8A6';

                const isHovered = hoveredDay === idx;
                const dateStr = day.date ?? '';

                return (
                  <div
                    key={idx}
                    className="relative flex-1 flex flex-col items-center justify-end h-full group"
                    onMouseEnter={() => setHoveredDay(idx)}
                    onMouseLeave={() => setHoveredDay(null)}
                  >
                    {/* Tooltip */}
                    {isHovered && (
                      <div className="absolute bottom-full mb-2 z-10 bg-[var(--card)] border border-[var(--card-border)] rounded-lg px-3 py-2 shadow-lg text-xs whitespace-nowrap pointer-events-none">
                        <p className="font-medium">{dateStr}</p>
                        <p className="text-[var(--muted)]">
                          {formatMinutesShort(minutes)}
                        </p>
                      </div>
                    )}

                    {/* Bar */}
                    <div
                      className="w-full rounded-t transition-all duration-200"
                      style={{
                        height: `${heightPct}%`,
                        minHeight: '2px',
                        backgroundColor: isHovered ? barColor : `${barColor}99`,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* X-axis labels (first, middle, last) */}
            {history.length > 0 && (
              <div className="flex justify-between px-2 mt-2">
                <span className="text-[10px] text-[var(--muted)]">
                  {[...history].reverse()[0]?.date ?? ''}
                </span>
                {history.length > 2 && (
                  <span className="text-[10px] text-[var(--muted)]">
                    {[...history].reverse()[Math.floor(history.length / 2)]?.date ?? ''}
                  </span>
                )}
                <span className="text-[10px] text-[var(--muted)]">
                  {[...history].reverse()[history.length - 1]?.date ?? ''}
                </span>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
