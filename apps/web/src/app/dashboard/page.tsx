'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, Mail, TrendingUp, ArrowRight, Bell, FileText, Send, Zap, Clock,
  CheckCircle2, Loader2, Eye, Search,
} from 'lucide-react';
import { Card, Skeleton } from '@/components/ui';
import { trpc } from '@/lib/trpc/client';

const jakarta = { fontFamily: "'Stack Sans Notch', sans-serif" };

function useGreeting(): string {
  const [greeting, setGreeting] = useState('Welcome back');
  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
  }, []);
  return greeting;
}

function timeAgo(date: Date | string): string {
  const diff = Math.max(0, Date.now() - new Date(date).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function resultMeta(type: string) {
  switch (type) {
    case 'email_sent': case 'campaign_started':
      return { icon: Send, color: 'text-[var(--primary)]', bg: 'bg-[var(--primary)]/10' };
    case 'contact_created': case 'contact_enriched':
      return { icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' };
    case 'content_created':
      return { icon: FileText, color: 'text-indigo-400', bg: 'bg-indigo-500/10' };
    default:
      return { icon: Zap, color: 'text-amber-400', bg: 'bg-amber-500/10' };
  }
}

export default function DashboardPage() {
  const greeting = useGreeting();

  const contacts = trpc.contacts.list.useQuery({ limit: 1 });
  const campaigns = trpc.campaigns.list.useQuery({ limit: 1, status: 'active' });
  const pipeline = trpc.pipeline.getStageCounts.useQuery();
  const recentActivity = trpc.activity.list.useQuery({ limit: 8 });

  const totalContacts = contacts.data?.total ?? 0;
  const activeCampaigns = campaigns.data?.total ?? 0;
  const pipelineTotal = pipeline.data
    ? Object.values(pipeline.data).reduce((sum, n) => sum + n, 0)
    : 0;

  const activities = recentActivity.data?.activities ?? [];

  return (
    <div className="max-w-4xl">
      {/* Greeting + Agent status */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight" style={jakarta}>{greeting}</h2>
        <div className="flex items-center gap-3 mt-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-emerald-400 font-medium">Agent active</span>
          </div>
          <span className="text-[var(--muted)] text-[10px]">&middot;</span>
          <span className="text-xs text-[var(--muted)]">
            {activeCampaigns > 0
              ? `${activeCampaigns} campaign${activeCampaigns !== 1 ? 's' : ''} running`
              : 'Waiting for first task'}
          </span>
        </div>
      </div>

      {/* Stats — compact row */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Contacts found', value: totalContacts, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10', href: '/dashboard/contacts', loading: contacts.isLoading },
          { label: 'Campaigns active', value: activeCampaigns, icon: Mail, color: 'text-[var(--primary)]', bg: 'bg-[var(--primary)]/10', href: '/dashboard/campaigns', loading: campaigns.isLoading },
          { label: 'In pipeline', value: pipelineTotal, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10', href: '/dashboard/contacts', loading: pipeline.isLoading },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href} className="block group">
              <Card hover padding="sm">
                {s.loading ? (
                  <><Skeleton className="h-4 w-1/2 mb-2" /><Skeleton className="h-6 w-1/3" /></>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center ${s.color} shrink-0`}>
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xl font-bold tracking-tight leading-none">{s.value}</p>
                      <p className="text-[10px] text-[var(--muted)] mt-0.5">{s.label}</p>
                    </div>
                  </div>
                )}
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Agent Results Feed — the main event */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold" style={jakarta}>Agent Results</h3>
          <Link href="/dashboard/activity" className="text-[11px] text-[var(--primary)] hover:underline">
            View all
          </Link>
        </div>

        {recentActivity.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} padding="sm">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-9 h-9 rounded-lg shrink-0" />
                  <div className="flex-1">
                    <Skeleton className="h-3.5 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-5 w-14 rounded-full shrink-0" />
                </div>
              </Card>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <Card padding="sm">
            <div className="py-10 text-center">
              <div className="w-12 h-12 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center mx-auto mb-3">
                <Zap size={20} className="text-[var(--primary)]" />
              </div>
              <p className="text-sm font-medium text-[var(--foreground)] mb-1">Your agent is getting started</p>
              <p className="text-xs text-[var(--muted)] max-w-[280px] mx-auto">Results will appear here as it works across your tools — finding leads, writing content, sending outreach.</p>
            </div>
          </Card>
        ) : (
          <div className="space-y-2">
            {activities.map((a) => {
              const rm = resultMeta(a.activityType);
              const Icon = rm.icon;
              return (
                <Card key={a.id} padding="sm" hover>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg ${rm.bg} flex items-center justify-center ${rm.color} shrink-0`}>
                      <Icon size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-[var(--foreground)] font-medium truncate">{a.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {a.channel && (
                          <span className="text-[10px] text-[var(--muted)] bg-white/[0.04] px-1.5 py-0.5 rounded font-medium">
                            {a.channel}
                          </span>
                        )}
                        <span className="text-[10px] text-[var(--muted)] flex items-center gap-1">
                          <Clock size={9} />
                          {timeAgo(a.createdAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CheckCircle2 size={12} className="text-emerald-400" />
                      <span className="text-[10px] text-emerald-400 font-medium">Done</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick links row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Approvals', icon: Bell, href: '/dashboard/approvals' },
          { label: 'Activity', icon: Clock, href: '/dashboard/activity' },
          { label: 'Content', icon: FileText, href: '/dashboard/content' },
        ].map((a) => {
          const Icon = a.icon;
          return (
            <Link key={a.label} href={a.href} className="block group">
              <Card hover padding="sm">
                <div className="flex items-center gap-2">
                  <Icon size={14} className="text-[var(--primary)] shrink-0" />
                  <span className="text-[13px] font-medium group-hover:text-[var(--primary)] transition-colors">{a.label}</span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
