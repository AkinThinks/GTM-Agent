'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Clock, CheckCircle2, AlertCircle, Loader2,
  XCircle, Pause, Flag, FileText, Check, MessageSquare,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Button, Skeleton, ProgressBar, useToast } from '@/components/ui';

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

function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// ── Type maps ─────────────────────────────────────────────────────────

type TaskStatus = 'queued' | 'in_progress' | 'waiting_approval' | 'completed' | 'failed' | 'cancelled';
type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

const STATUS_CONFIG: Record<TaskStatus, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'default'; icon: React.ReactNode }> = {
  queued: { label: 'Queued', variant: 'default', icon: <Clock size={14} /> },
  in_progress: { label: 'In Progress', variant: 'info', icon: <Loader2 size={14} className="animate-spin" /> },
  waiting_approval: { label: 'Waiting Approval', variant: 'warning', icon: <AlertCircle size={14} /> },
  completed: { label: 'Completed', variant: 'success', icon: <CheckCircle2 size={14} /> },
  failed: { label: 'Failed', variant: 'error', icon: <XCircle size={14} /> },
  cancelled: { label: 'Cancelled', variant: 'default', icon: <Pause size={14} /> },
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: 'text-slate-400',
  normal: 'text-blue-400',
  high: 'text-amber-400',
  urgent: 'text-red-400',
};

const PRIORITY_BG: Record<TaskPriority, string> = {
  low: 'bg-slate-500/10',
  normal: 'bg-blue-500/10',
  high: 'bg-amber-500/10',
  urgent: 'bg-red-500/10',
};

// ── Component ─────────────────────────────────────────────────────────

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { toast } = useToast();
  const [addUpdateText, setAddUpdateText] = useState('');

  // Queries
  const taskQuery = trpc.tasks.get.useQuery({ id });
  const utils = trpc.useUtils();

  // Mutations
  const approveMutation = trpc.tasks.approve.useMutation({
    onSuccess: () => {
      toast('success', 'Task approved and moved to in progress');
      utils.tasks.get.invalidate({ id });
    },
    onError: () => {
      toast('error', 'Failed to approve task');
    },
  });

  const addUpdateMutation = trpc.tasks.addUpdate.useMutation({
    onSuccess: () => {
      toast('success', 'Update added');
      setAddUpdateText('');
      utils.tasks.get.invalidate({ id });
    },
    onError: () => {
      toast('error', 'Failed to add update');
    },
  });

  // Loading
  if (taskQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <Skeleton className="h-5 w-32 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-4 w-1/2" />
            </Card>
            <Card>
              <Skeleton className="h-5 w-32 mb-4" />
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full mb-3" />
              ))}
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <Skeleton className="h-5 w-24 mb-4" />
              <Skeleton className="h-10 w-full" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const task = taskQuery.data;

  // Not found
  if (!task) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/tasks"
          className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Task Center
        </Link>
        <Card>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <h3 className="text-lg font-semibold mb-2">Task not found</h3>
            <p className="text-sm text-[var(--muted)]">
              This task may have been deleted or you don&apos;t have access.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const status = (task.status as TaskStatus) || 'queued';
  const priority = (task.priority as TaskPriority) || 'normal';
  const statusCfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.queued;
  const updates = task.updates ?? [];
  const latestProgress = updates.length > 0
    ? Math.max(...updates.map((u) => u.progressPct ?? 0))
    : 0;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/dashboard/tasks"
        className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
      >
        <ArrowLeft size={16} />
        Back to Task Center
      </Link>

      {/* Task Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">{task.title}</h1>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Status */}
          <Badge variant={statusCfg.variant}>
            <span className="flex items-center gap-1">
              {statusCfg.icon}
              {statusCfg.label}
            </span>
          </Badge>

          {/* Priority */}
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${PRIORITY_BG[priority]} ${PRIORITY_COLORS[priority]}`}>
            <Flag size={10} />
            {priority}
          </span>

          {/* Type */}
          <Badge variant="default">{task.type}</Badge>

          {/* Source */}
          {task.source && (
            <span className="text-xs text-[var(--muted)]">
              Source: {task.source.replace(/_/g, ' ')}
            </span>
          )}
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          {task.description && (
            <Card>
              <h2 className="text-sm font-semibold mb-3 text-[var(--foreground)]">Description</h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-wrap">
                {task.description}
              </p>
            </Card>
          )}

          {/* Progress bar (if there are updates) */}
          {updates.length > 0 && (
            <Card>
              <h2 className="text-sm font-semibold mb-3 text-[var(--foreground)]">Progress</h2>
              <ProgressBar value={latestProgress} max={100} label="Task Progress" />
            </Card>
          )}

          {/* Progress Timeline */}
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Task Updates</h2>

            {updates.length === 0 ? (
              <p className="text-xs text-[var(--muted)] py-4 text-center">
                No updates yet. Updates will appear here as the agent works on this task.
              </p>
            ) : (
              <div className="relative pl-6 border-l border-white/[0.08] space-y-5">
                {updates.map((update) => {
                  const pct = update.progressPct ?? 0;
                  const progressColor =
                    pct >= 100 ? 'bg-emerald-400'
                    : pct >= 50 ? 'bg-blue-400'
                    : pct > 0 ? 'bg-amber-400'
                    : 'bg-[var(--muted)]';

                  return (
                    <div key={update.id} className="relative">
                      {/* Timeline dot */}
                      <div className={`absolute -left-[29px] top-1 w-2.5 h-2.5 rounded-full ${progressColor}`} />

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="text-xs text-[var(--muted)]">
                            {formatDateTime(update.createdAt)}
                          </span>
                          {pct > 0 && (
                            <span className="text-xs font-medium text-[var(--foreground)]">
                              {pct}%
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[var(--foreground)] leading-relaxed">
                          {update.updateText}
                        </p>

                        {/* Progress mini-bar */}
                        {pct > 0 && (
                          <div className="w-full max-w-xs h-1.5 rounded-full bg-[var(--card-border)] overflow-hidden mt-1">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}

                        {/* Artifacts */}
                        {Array.isArray(update.artifacts) && update.artifacts.length > 0 && (
                          <div className="mt-2">
                            <p className="text-[10px] text-[var(--muted)] uppercase tracking-wide mb-1">Artifacts</p>
                            <div className="flex flex-wrap gap-2">
                              {(update.artifacts as Record<string, unknown>[]).map((artifact, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/5 text-xs text-[var(--muted)]"
                                >
                                  <FileText size={10} />
                                  {(artifact.name as string) || `Artifact ${idx + 1}`}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add update form */}
            {status !== 'completed' && status !== 'failed' && status !== 'cancelled' && (
              <div className="mt-6 pt-4 border-t border-white/[0.06]">
                <div className="flex gap-3">
                  <textarea
                    value={addUpdateText}
                    onChange={(e) => setAddUpdateText(e.target.value)}
                    placeholder="Add an update to this task..."
                    rows={2}
                    className="flex-1 px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm resize-none transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] placeholder:text-[var(--muted)]"
                  />
                  <Button
                    size="sm"
                    disabled={!addUpdateText.trim()}
                    loading={addUpdateMutation.isPending}
                    onClick={() => {
                      addUpdateMutation.mutate({
                        taskId: id,
                        updateText: addUpdateText.trim(),
                      });
                    }}
                  >
                    <MessageSquare size={14} />
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Result section */}
          {task.resultSummary && (
            <Card>
              <h2 className="text-sm font-semibold mb-3 text-[var(--foreground)]">Result Summary</h2>
              <div className="bg-white/[0.04] rounded-lg p-4 text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">
                {task.resultSummary}
              </div>
            </Card>
          )}

          {/* Raw result data */}
          {task.result != null && (
            <Card>
              <h2 className="text-sm font-semibold mb-3 text-[var(--foreground)]">Result Data</h2>
              <pre className="bg-[#0a0d1a] border border-white/[0.08] rounded-lg p-4 overflow-x-auto text-xs text-emerald-400 font-mono leading-relaxed">
                {JSON.stringify(task.result, null, 2)}
              </pre>
            </Card>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Approval section */}
          {status === 'waiting_approval' && (
            <Card>
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle size={16} className="text-amber-400" />
                <h2 className="text-sm font-semibold text-[var(--foreground)]">Approval Required</h2>
              </div>
              <p className="text-xs text-[var(--muted)] mb-4">
                This task is waiting for your approval before it can proceed.
              </p>
              <Button
                className="w-full"
                onClick={() => approveMutation.mutate({ id })}
                loading={approveMutation.isPending}
              >
                <Check size={14} className="mr-2" />
                Approve Task
              </Button>
            </Card>
          )}

          {/* Details card */}
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Details</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--muted)]">Status</span>
                <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--muted)]">Priority</span>
                <span className={`text-xs font-medium ${PRIORITY_COLORS[priority]}`}>{priority}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--muted)]">Type</span>
                <span className="text-xs text-[var(--foreground)]">{task.type}</span>
              </div>
              {task.source && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--muted)]">Source</span>
                  <span className="text-xs text-[var(--foreground)]">{task.source.replace(/_/g, ' ')}</span>
                </div>
              )}
              {task.estimatedDurationMinutes && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--muted)]">Estimated Duration</span>
                  <span className="text-xs text-[var(--foreground)]">{task.estimatedDurationMinutes} min</span>
                </div>
              )}
              {task.requiresApproval && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--muted)]">Requires Approval</span>
                  <Badge variant="warning">Yes</Badge>
                </div>
              )}
            </div>
          </Card>

          {/* Timestamps card */}
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Timeline</h2>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[var(--muted)]">Created</p>
                <p className="text-sm">{formatDateTime(task.createdAt)}</p>
              </div>
              {task.startedAt && (
                <div>
                  <p className="text-xs text-[var(--muted)]">Started</p>
                  <p className="text-sm">{formatDateTime(task.startedAt)}</p>
                </div>
              )}
              {task.approvedAt && (
                <div>
                  <p className="text-xs text-[var(--muted)]">Approved</p>
                  <p className="text-sm">{formatDateTime(task.approvedAt)}</p>
                </div>
              )}
              {task.completedAt && (
                <div>
                  <p className="text-xs text-[var(--muted)]">Completed</p>
                  <p className="text-sm">{formatDateTime(task.completedAt)}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-[var(--muted)]">Last Updated</p>
                <p className="text-sm">{timeAgo(task.updatedAt)}</p>
              </div>
            </div>
          </Card>

          {/* Related items */}
          {(task.relatedContactId || task.relatedCampaignId) && (
            <Card>
              <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Related</h2>
              <div className="space-y-2">
                {task.relatedContactId && (
                  <Link
                    href={`/dashboard/contacts/${task.relatedContactId}`}
                    className="flex items-center gap-2 text-sm text-[var(--primary)] hover:underline"
                  >
                    View Contact
                  </Link>
                )}
                {task.relatedCampaignId && (
                  <Link
                    href={`/dashboard/campaigns`}
                    className="flex items-center gap-2 text-sm text-[var(--primary)] hover:underline"
                  >
                    View Campaign
                  </Link>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
