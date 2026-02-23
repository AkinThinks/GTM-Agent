'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, Input, Select, Skeleton, EmptyState, Dialog, Tabs } from '@/components/ui';
import {
  Eye,
  Bell,
  Plus,
  Pause,
  Play,
  Trash2,
  ExternalLink,
  Check,
  TrendingUp,
  Newspaper,
  Briefcase,
  MessageSquare,
  Star,
  Globe,
  BookOpen,
} from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────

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

// ─── Constants ────────────────────────────────────────────────────

type WatchType =
  | 'competitor_pricing'
  | 'news_mention'
  | 'job_posting'
  | 'social_mention'
  | 'review_site'
  | 'website_change'
  | 'industry_news';

type AlertSeverity = 'info' | 'notable' | 'important' | 'urgent';

const WATCH_TYPE_LABELS: Record<WatchType, string> = {
  competitor_pricing: 'Competitor Pricing',
  news_mention: 'News Mention',
  job_posting: 'Job Posting',
  social_mention: 'Social Mention',
  review_site: 'Review Site',
  website_change: 'Website Change',
  industry_news: 'Industry News',
};

const WATCH_TYPE_ICONS: Record<WatchType, React.ReactNode> = {
  competitor_pricing: <TrendingUp size={16} />,
  news_mention: <Newspaper size={16} />,
  job_posting: <Briefcase size={16} />,
  social_mention: <MessageSquare size={16} />,
  review_site: <Star size={16} />,
  website_change: <Globe size={16} />,
  industry_news: <BookOpen size={16} />,
};

const FREQUENCY_LABELS: Record<string, string> = {
  hourly: 'Hourly',
  daily: 'Daily',
  weekly: 'Weekly',
};

const SEVERITY_COLORS: Record<AlertSeverity, string> = {
  info: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  notable: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  important: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  urgent: 'bg-red-500/10 text-red-400 border-red-500/20',
};

const SEVERITY_DOT: Record<AlertSeverity, string> = {
  info: 'bg-blue-400',
  notable: 'bg-teal-400',
  important: 'bg-amber-400',
  urgent: 'bg-red-400',
};

const SEVERITY_BADGE_VARIANT: Record<AlertSeverity, 'info' | 'success' | 'warning' | 'error'> = {
  info: 'info',
  notable: 'success',
  important: 'warning',
  urgent: 'error',
};

// ─── Component ────────────────────────────────────────────────────

export default function MonitoringPage() {
  const [activeTab, setActiveTab] = useState('watches');

  // Watches state
  const [showCreate, setShowCreate] = useState(false);
  const [newWatchType, setNewWatchType] = useState<string>('competitor_pricing');
  const [newDescription, setNewDescription] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newFrequency, setNewFrequency] = useState('daily');

  // Alerts state
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [showAcknowledged, setShowAcknowledged] = useState(false);

  // Queries
  const stats = trpc.monitoring.getStats.useQuery();
  const watches = trpc.monitoring.listWatches.useQuery({
    limit: 50,
    offset: 0,
  });
  const alerts = trpc.monitoring.listAlerts.useQuery({
    limit: 50,
    offset: 0,
    severity: severityFilter || undefined,
    acknowledged: showAcknowledged ? undefined : false,
  });

  // Mutations
  const utils = trpc.useUtils();

  const createWatch = trpc.monitoring.createWatch.useMutation({
    onSuccess: () => {
      utils.monitoring.listWatches.invalidate();
      utils.monitoring.getStats.invalidate();
      setShowCreate(false);
      setNewWatchType('competitor_pricing');
      setNewDescription('');
      setNewUrl('');
      setNewFrequency('daily');
    },
  });

  const updateWatch = trpc.monitoring.updateWatch.useMutation({
    onSuccess: () => {
      utils.monitoring.listWatches.invalidate();
      utils.monitoring.getStats.invalidate();
    },
  });

  const deleteWatch = trpc.monitoring.deleteWatch.useMutation({
    onSuccess: () => {
      utils.monitoring.listWatches.invalidate();
      utils.monitoring.getStats.invalidate();
    },
  });

  const acknowledgeAlert = trpc.monitoring.acknowledgeAlert.useMutation({
    onSuccess: () => {
      utils.monitoring.listAlerts.invalidate();
      utils.monitoring.getStats.invalidate();
    },
  });

  const watchItems = watches.data?.watches ?? [];
  const alertItems = alerts.data?.alerts ?? [];
  const activeWatches = stats.data?.activeWatches ?? 0;
  const unacknowledgedAlerts = stats.data?.unacknowledgedAlerts ?? 0;

  const severityPills: { value: string; label: string }[] = [
    { value: '', label: 'All' },
    { value: 'info', label: 'Info' },
    { value: 'notable', label: 'Notable' },
    { value: 'important', label: 'Important' },
    { value: 'urgent', label: 'Urgent' },
  ];

  return (
    <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold">Monitoring</h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Track competitors, news, and market changes automatically
          </p>
        </div>
        <div className="flex items-center gap-3">
          {stats.isLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-sm text-[var(--muted)]">
                <Eye size={14} className="text-[var(--primary)]" />
                <span className="font-medium text-[var(--foreground)]">{activeWatches}</span> active
              </div>
              <div className="w-px h-4 bg-[var(--card-border)]" />
              <div className="flex items-center gap-1.5 text-sm text-[var(--muted)]">
                <Bell size={14} className={unacknowledgedAlerts > 0 ? 'text-amber-400' : 'text-[var(--primary)]'} />
                <span className="font-medium text-[var(--foreground)]">{unacknowledgedAlerts}</span> unread
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <Tabs
          tabs={[
            { id: 'watches', label: 'Watches' },
            { id: 'alerts', label: 'Alerts' },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {/* ─── Watches Tab ────────────────────────────────────────────── */}
      {activeTab === 'watches' && (
        <div>
          {/* New Watch button */}
          <div className="flex justify-end mb-4">
            <Button onClick={() => setShowCreate(true)}>
              <Plus size={16} className="mr-1.5" />
              New Watch
            </Button>
          </div>

          {/* Watch cards */}
          {watches.isLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <Skeleton className="h-24 w-full" />
                </Card>
              ))}
            </div>
          ) : watchItems.length === 0 ? (
            <EmptyState
              icon={<Eye size={28} />}
              title="No watches yet"
              description="Set up watches to monitor competitors, news mentions, job postings, and more."
              action={
                <Button onClick={() => setShowCreate(true)}>
                  <Plus size={16} className="mr-1.5" />
                  Create Watch
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {watchItems.map((watch) => {
                const wType = watch.watchType as WatchType;
                return (
                  <Card key={watch.id}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] shrink-0">
                          {WATCH_TYPE_ICONS[wType] ?? <Eye size={16} />}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm truncate">{watch.targetDescription}</h4>
                          <Badge variant="default" className="mt-0.5">
                            {WATCH_TYPE_LABELS[wType] ?? watch.watchType}
                          </Badge>
                        </div>
                      </div>
                      <Badge variant={watch.status === 'active' ? 'success' : 'warning'}>
                        {watch.status}
                      </Badge>
                    </div>

                    {watch.targetUrl && (
                      <p className="text-xs text-[var(--muted)] truncate mb-2">
                        {watch.targetUrl}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-xs text-[var(--muted)] mb-3">
                      <span className="flex items-center gap-1">
                        Frequency: <span className="font-medium text-[var(--foreground)]">{FREQUENCY_LABELS[watch.checkFrequency] ?? watch.checkFrequency}</span>
                      </span>
                      <span className="w-px h-3 bg-[var(--card-border)]" />
                      <span>
                        Last checked: {watch.lastCheckedAt ? timeAgo(watch.lastCheckedAt) : 'Never'}
                      </span>
                    </div>

                    {/* Alerts count + actions */}
                    <div className="flex items-center justify-between pt-3 border-t border-[var(--card-border)]">
                      <div className="flex items-center gap-1.5">
                        <Bell size={12} className="text-[var(--muted)]" />
                        <span className="text-xs text-[var(--muted)]">
                          {watch.alertsCount ?? 0} alert{(watch.alertsCount ?? 0) !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            updateWatch.mutate({
                              id: watch.id,
                              status: watch.status === 'active' ? 'paused' : 'active',
                            })
                          }
                          className="p-1.5 rounded-md hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 cursor-pointer"
                          title={watch.status === 'active' ? 'Pause' : 'Resume'}
                        >
                          {watch.status === 'active' ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                        <button
                          onClick={() => deleteWatch.mutate({ id: watch.id })}
                          className="p-1.5 rounded-md hover:bg-red-500/10 text-[var(--muted)] hover:text-red-400 transition-colors duration-200 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Results count */}
          {watches.data && watches.data.total > 0 && (
            <p className="text-xs text-[var(--muted)] text-center pt-4">
              Showing {watchItems.length} of {watches.data.total} watches
            </p>
          )}
        </div>
      )}

      {/* ─── Alerts Tab ─────────────────────────────────────────────── */}
      {activeTab === 'alerts' && (
        <div>
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            {/* Severity pills */}
            <div className="flex gap-1 p-1 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
              {severityPills.map((pill) => (
                <button
                  key={pill.value}
                  onClick={() => setSeverityFilter(pill.value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-200 cursor-pointer ${
                    severityFilter === pill.value
                      ? 'bg-[var(--primary)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* Acknowledged toggle */}
            <button
              onClick={() => setShowAcknowledged(!showAcknowledged)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-200 cursor-pointer ${
                showAcknowledged
                  ? 'border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/5'
                  : 'border-[var(--card-border)] text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Check size={12} />
              Show acknowledged
            </button>
          </div>

          {/* Alert cards */}
          {alerts.isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <Skeleton className="h-16 w-full" />
                </Card>
              ))}
            </div>
          ) : alertItems.length === 0 ? (
            <EmptyState
              icon={<Bell size={28} />}
              title="No alerts"
              description={
                severityFilter || !showAcknowledged
                  ? 'No alerts match your current filters. Try adjusting the severity or showing acknowledged alerts.'
                  : 'Alerts will appear here when your watches detect changes or notable events.'
              }
            />
          ) : (
            <div className="space-y-3">
              {alertItems.map((alert) => {
                const severity = (alert.severity ?? 'info') as AlertSeverity;
                return (
                  <Card key={alert.id} padding="sm">
                    <div className="flex items-start gap-3">
                      {/* Severity indicator */}
                      <div className="flex flex-col items-center pt-1 shrink-0">
                        <div className={`w-2.5 h-2.5 rounded-full ${SEVERITY_DOT[severity]}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <Badge variant={SEVERITY_BADGE_VARIANT[severity]}>
                            {severity}
                          </Badge>
                          {alert.acknowledged && (
                            <Badge variant="default">acknowledged</Badge>
                          )}
                        </div>

                        <p className="text-sm text-[var(--foreground)] mb-2">
                          {alert.alertText}
                        </p>

                        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
                          <span>{timeAgo(alert.createdAt)}</span>
                          {alert.evidenceUrl && (
                            <>
                              <span className="w-px h-3 bg-[var(--card-border)]" />
                              <a
                                href={alert.evidenceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[var(--primary)] hover:underline"
                              >
                                <ExternalLink size={11} />
                                Evidence
                              </a>
                            </>
                          )}
                          {alert.acknowledgedAt && (
                            <>
                              <span className="w-px h-3 bg-[var(--card-border)]" />
                              <span>Acknowledged {timeAgo(alert.acknowledgedAt)}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Acknowledge button */}
                      {!alert.acknowledged && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => acknowledgeAlert.mutate({ id: alert.id })}
                          loading={acknowledgeAlert.isPending}
                          className="shrink-0"
                        >
                          <Check size={14} className="mr-1" />
                          Ack
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}

              {/* Results count */}
              {alerts.data && alerts.data.total > 0 && (
                <p className="text-xs text-[var(--muted)] text-center pt-2">
                  Showing {alertItems.length} of {alerts.data.total} alerts
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── Create Watch Dialog ────────────────────────────────────── */}
      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="New Watch">
        <div className="space-y-4">
          <Select
            label="Watch Type"
            value={newWatchType}
            onChange={setNewWatchType}
            options={[
              { value: 'competitor_pricing', label: 'Competitor Pricing' },
              { value: 'news_mention', label: 'News Mention' },
              { value: 'job_posting', label: 'Job Posting' },
              { value: 'social_mention', label: 'Social Mention' },
              { value: 'review_site', label: 'Review Site' },
              { value: 'website_change', label: 'Website Change' },
              { value: 'industry_news', label: 'Industry News' },
            ]}
          />
          <Input
            label="Description"
            placeholder="e.g., Monitor Acme Corp pricing page"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
          />
          <Input
            label="Target URL (optional)"
            placeholder="https://example.com/pricing"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
          />
          <Select
            label="Check Frequency"
            value={newFrequency}
            onChange={setNewFrequency}
            options={[
              { value: 'hourly', label: 'Hourly' },
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
            ]}
          />
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                createWatch.mutate({
                  watchType: newWatchType as WatchType,
                  targetDescription: newDescription,
                  targetUrl: newUrl || undefined,
                  checkFrequency: newFrequency,
                })
              }
              loading={createWatch.isPending}
              disabled={!newDescription.trim()}
            >
              Create Watch
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
