'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Activity, Mail, MessageSquare, Phone, Globe, Zap,
  FileText, Users, Send, Eye, BarChart3, Settings,
  Loader2, ChevronDown,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Button, Select, Skeleton, EmptyState, StatCard } from '@/components/ui';

// ── Helpers ───────────────────────────────────────────────────────────

function timeAgo(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ── Activity type configuration ───────────────────────────────────────

const ACTIVITY_TYPE_CONFIG: Record<string, { icon: React.ReactNode; variant: 'success' | 'warning' | 'error' | 'info' | 'default'; label: string }> = {
  email_sent: { icon: <Send size={14} />, variant: 'success', label: 'Email Sent' },
  email_received: { icon: <Mail size={14} />, variant: 'info', label: 'Email Received' },
  email_opened: { icon: <Eye size={14} />, variant: 'info', label: 'Email Opened' },
  email_clicked: { icon: <Zap size={14} />, variant: 'success', label: 'Email Clicked' },
  email_bounced: { icon: <Mail size={14} />, variant: 'error', label: 'Email Bounced' },
  call_made: { icon: <Phone size={14} />, variant: 'info', label: 'Call Made' },
  call_received: { icon: <Phone size={14} />, variant: 'success', label: 'Call Received' },
  meeting_scheduled: { icon: <Users size={14} />, variant: 'success', label: 'Meeting Scheduled' },
  message_sent: { icon: <MessageSquare size={14} />, variant: 'info', label: 'Message Sent' },
  message_received: { icon: <MessageSquare size={14} />, variant: 'success', label: 'Message Received' },
  task_created: { icon: <FileText size={14} />, variant: 'info', label: 'Task Created' },
  task_completed: { icon: <FileText size={14} />, variant: 'success', label: 'Task Completed' },
  contact_added: { icon: <Users size={14} />, variant: 'info', label: 'Contact Added' },
  contact_updated: { icon: <Users size={14} />, variant: 'default', label: 'Contact Updated' },
  campaign_launched: { icon: <Zap size={14} />, variant: 'success', label: 'Campaign Launched' },
  campaign_paused: { icon: <Zap size={14} />, variant: 'warning', label: 'Campaign Paused' },
  research_completed: { icon: <BarChart3 size={14} />, variant: 'success', label: 'Research Completed' },
  content_created: { icon: <FileText size={14} />, variant: 'info', label: 'Content Created' },
  content_published: { icon: <Globe size={14} />, variant: 'success', label: 'Content Published' },
  approval_requested: { icon: <Settings size={14} />, variant: 'warning', label: 'Approval Requested' },
  approval_granted: { icon: <Settings size={14} />, variant: 'success', label: 'Approval Granted' },
  system: { icon: <Settings size={14} />, variant: 'default', label: 'System' },
};

function getActivityConfig(type: string) {
  return ACTIVITY_TYPE_CONFIG[type] ?? {
    icon: <Activity size={14} />,
    variant: 'default' as const,
    label: type.replace(/_/g, ' '),
  };
}

// ── Channel configuration ─────────────────────────────────────────────

const CHANNEL_CONFIG: Record<string, { variant: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  email: { variant: 'info' },
  slack: { variant: 'success' },
  whatsapp: { variant: 'success' },
  linkedin: { variant: 'info' },
  phone: { variant: 'warning' },
  web: { variant: 'default' },
  telegram: { variant: 'info' },
  discord: { variant: 'info' },
};

// ── Filter options ────────────────────────────────────────────────────

const ACTIVITY_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'email_sent', label: 'Email Sent' },
  { value: 'email_received', label: 'Email Received' },
  { value: 'email_opened', label: 'Email Opened' },
  { value: 'email_clicked', label: 'Email Clicked' },
  { value: 'call_made', label: 'Call Made' },
  { value: 'call_received', label: 'Call Received' },
  { value: 'meeting_scheduled', label: 'Meeting Scheduled' },
  { value: 'message_sent', label: 'Message Sent' },
  { value: 'message_received', label: 'Message Received' },
  { value: 'task_created', label: 'Task Created' },
  { value: 'task_completed', label: 'Task Completed' },
  { value: 'contact_added', label: 'Contact Added' },
  { value: 'campaign_launched', label: 'Campaign Launched' },
  { value: 'research_completed', label: 'Research Completed' },
  { value: 'content_created', label: 'Content Created' },
  { value: 'content_published', label: 'Content Published' },
  { value: 'approval_requested', label: 'Approval Requested' },
];

const CHANNEL_OPTIONS = [
  { value: '', label: 'All Channels' },
  { value: 'email', label: 'Email' },
  { value: 'slack', label: 'Slack' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'phone', label: 'Phone' },
  { value: 'web', label: 'Web' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'discord', label: 'Discord' },
];

const PAGE_SIZE = 30;

// ── Component ─────────────────────────────────────────────────────────

export default function ActivityFeedPage() {
  const [typeFilter, setTypeFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Queries
  const statsQuery = trpc.activity.getStats.useQuery();
  const activitiesQuery = trpc.activity.list.useQuery({
    limit: visibleCount,
    offset: 0,
    activityType: typeFilter || undefined,
    channel: channelFilter || undefined,
  });

  const activities = activitiesQuery.data?.activities ?? [];
  const total = activitiesQuery.data?.total ?? 0;
  const hasMore = visibleCount < total;

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + PAGE_SIZE);
  };

  const handleFilterChange = (setter: (v: string) => void) => (value: string) => {
    setter(value);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
            Activity Feed
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            A chronological record of all GTM activity across channels
          </p>
        </div>
      </div>

      {/* Stats */}
      {statsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-12" />
            </Card>
          ))}
        </div>
      ) : statsQuery.data ? (
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Today" value={statsQuery.data.today} sub="activities today" />
          <StatCard label="Total" value={statsQuery.data.total} sub="all time" />
        </div>
      ) : null}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-52">
          <Select
            label="Activity Type"
            value={typeFilter}
            onChange={handleFilterChange(setTypeFilter)}
            options={ACTIVITY_TYPE_OPTIONS}
          />
        </div>
        <div className="w-44">
          <Select
            label="Channel"
            value={channelFilter}
            onChange={handleFilterChange(setChannelFilter)}
            options={CHANNEL_OPTIONS}
          />
        </div>
        {(typeFilter || channelFilter) && (
          <button
            onClick={() => {
              setTypeFilter('');
              setChannelFilter('');
              setVisibleCount(PAGE_SIZE);
            }}
            className="text-xs text-[var(--primary)] hover:underline cursor-pointer pb-2.5"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Activity List */}
      {activitiesQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} padding="sm">
              <div className="flex items-start gap-3">
                <Skeleton className="w-9 h-9 rounded-lg shrink-0" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-3 w-full mb-1" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
                <Skeleton className="h-3 w-16 shrink-0" />
              </div>
            </Card>
          ))}
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          icon={<Activity size={28} />}
          title="No activity yet"
          description={
            typeFilter || channelFilter
              ? 'No activities match your current filters. Try adjusting or clearing them.'
              : 'Activity will appear here as your agent sends emails, makes calls, completes tasks, and more.'
          }
        />
      ) : (
        <div className="space-y-3">
          {activities.map((activity) => {
            const config = getActivityConfig(activity.activityType);
            const channelCfg = activity.channel
              ? CHANNEL_CONFIG[activity.channel] ?? { variant: 'default' as const }
              : null;

            return (
              <Card key={activity.id} padding="sm">
                <div className="flex items-start gap-3">
                  {/* Activity type icon */}
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    config.variant === 'success' ? 'bg-emerald-500/10 text-emerald-400'
                    : config.variant === 'warning' ? 'bg-amber-500/10 text-amber-400'
                    : config.variant === 'error' ? 'bg-red-500/10 text-red-400'
                    : config.variant === 'info' ? 'bg-blue-500/10 text-blue-400'
                    : 'bg-white/10 text-[var(--muted)]'
                  }`}>
                    {config.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Badge variant={config.variant}>{config.label}</Badge>
                      {activity.channel && channelCfg && (
                        <Badge variant={channelCfg.variant}>{activity.channel}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-[var(--foreground)] leading-relaxed">
                      {activity.description}
                    </p>

                    {/* Related links */}
                    {(activity.relatedTaskId || activity.relatedContactId || activity.relatedCampaignId) && (
                      <div className="flex items-center gap-3 mt-2">
                        {activity.relatedTaskId && (
                          <Link
                            href={`/dashboard/tasks/${activity.relatedTaskId}`}
                            className="text-xs text-[var(--primary)] hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            View Task
                          </Link>
                        )}
                        {activity.relatedContactId && (
                          <Link
                            href={`/dashboard/contacts/${activity.relatedContactId}`}
                            className="text-xs text-[var(--primary)] hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            View Contact
                          </Link>
                        )}
                        {activity.relatedCampaignId && (
                          <Link
                            href={`/dashboard/campaigns`}
                            className="text-xs text-[var(--primary)] hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            View Campaign
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Timestamp */}
                  <span className="text-xs text-[var(--muted)] shrink-0 whitespace-nowrap">
                    {timeAgo(activity.createdAt)}
                  </span>
                </div>
              </Card>
            );
          })}

          {/* Load more / count */}
          <div className="flex flex-col items-center gap-3 pt-2">
            <p className="text-xs text-[var(--muted)]">
              Showing {activities.length} of {total} activities
            </p>
            {hasMore && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleLoadMore}
                loading={activitiesQuery.isFetching}
              >
                <ChevronDown size={14} className="mr-2" />
                Load More
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
