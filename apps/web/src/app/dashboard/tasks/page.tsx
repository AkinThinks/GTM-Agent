'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ListTodo, Plus, Search, Clock, CheckCircle2, AlertCircle,
  Loader2, XCircle, Pause, Flag, Sparkles, FileText, Mail,
  BarChart3, Settings, Eye, Palette, MoreHorizontal,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import {
  Card, Button, Badge, Select, Skeleton, EmptyState,
  Dialog, Input, StatCard,
} from '@/components/ui';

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

// ── Type / Status / Priority maps ─────────────────────────────────────

type TaskStatus = 'queued' | 'in_progress' | 'waiting_approval' | 'completed' | 'failed' | 'cancelled';
type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';
type TaskType = 'research' | 'content' | 'outreach' | 'analysis' | 'setup' | 'monitoring' | 'creative' | 'admin' | 'other';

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

const TYPE_ICONS: Record<TaskType, React.ReactNode> = {
  research: <Search size={14} />,
  content: <FileText size={14} />,
  outreach: <Mail size={14} />,
  analysis: <BarChart3 size={14} />,
  setup: <Settings size={14} />,
  monitoring: <Eye size={14} />,
  creative: <Palette size={14} />,
  admin: <Settings size={14} />,
  other: <MoreHorizontal size={14} />,
};

const STATUS_PILLS: { value: string; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'queued', label: 'Queued' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'waiting_approval', label: 'Waiting Approval' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'research', label: 'Research' },
  { value: 'content', label: 'Content' },
  { value: 'outreach', label: 'Outreach' },
  { value: 'analysis', label: 'Analysis' },
  { value: 'setup', label: 'Setup' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'creative', label: 'Creative' },
  { value: 'admin', label: 'Admin' },
  { value: 'other', label: 'Other' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'All Priorities' },
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

// ── Component ─────────────────────────────────────────────────────────

export default function TaskCenterPage() {
  const router = useRouter();

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Create dialog
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newType, setNewType] = useState('other');
  const [newPriority, setNewPriority] = useState('normal');

  // Queries
  const statsQuery = trpc.tasks.stats.useQuery();
  const tasksQuery = trpc.tasks.list.useQuery({
    limit: 50,
    offset: 0,
    status: statusFilter || undefined,
    type: typeFilter || undefined,
    priority: priorityFilter || undefined,
  });

  // Mutations
  const utils = trpc.useUtils();
  const createMutation = trpc.tasks.create.useMutation({
    onSuccess: () => {
      utils.tasks.list.invalidate();
      utils.tasks.stats.invalidate();
      setShowCreate(false);
      setNewTitle('');
      setNewDescription('');
      setNewType('other');
      setNewPriority('normal');
    },
  });

  const tasks = tasksQuery.data?.tasks ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
            Task Center
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Manage and monitor all agent tasks in one place
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus size={16} className="mr-2" />
          New Task
        </Button>
      </div>

      {/* Stats Row */}
      {statsQuery.isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-12" />
            </Card>
          ))}
        </div>
      ) : statsQuery.data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Tasks" value={statsQuery.data.total} />
          <StatCard label="Active" value={statsQuery.data.active} />
          <StatCard label="Queued" value={statsQuery.data.queued} />
          <StatCard label="Waiting Approval" value={statsQuery.data.waitingApproval} />
        </div>
      ) : null}

      {/* Filter Bar */}
      <div className="space-y-4">
        {/* Status Pills */}
        <div className="flex flex-wrap gap-2">
          {STATUS_PILLS.map((pill) => (
            <button
              key={pill.value}
              onClick={() => setStatusFilter(pill.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer ${
                statusFilter === pill.value
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--primary)]/50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Type + Priority Dropdowns */}
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-44">
            <Select value={typeFilter} onChange={setTypeFilter} options={TYPE_OPTIONS} />
          </div>
          <div className="w-44">
            <Select value={priorityFilter} onChange={setPriorityFilter} options={PRIORITY_OPTIONS} />
          </div>
          {(statusFilter || typeFilter || priorityFilter) && (
            <button
              onClick={() => {
                setStatusFilter('');
                setTypeFilter('');
                setPriorityFilter('');
              }}
              className="text-xs text-[var(--primary)] hover:underline cursor-pointer pb-2.5"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Task List */}
      {tasksQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo size={28} />}
          title="No tasks found"
          description={
            statusFilter || typeFilter || priorityFilter
              ? 'No tasks match your current filters. Try adjusting or clearing them.'
              : 'Create your first task to get started. Your agent will also create tasks automatically as it works.'
          }
          action={
            !statusFilter && !typeFilter && !priorityFilter ? (
              <Button onClick={() => setShowCreate(true)}>
                <Plus size={16} className="mr-2" />
                Create Task
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const status = (task.status as TaskStatus) || 'queued';
            const priority = (task.priority as TaskPriority) || 'normal';
            const type = (task.type as TaskType) || 'other';
            const statusCfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.queued;

            return (
              <Card
                key={task.id}
                hover
                padding="sm"
                onClick={() => router.push(`/dashboard/tasks/${task.id}`)}
              >
                <div className="flex items-start gap-4">
                  {/* Type icon */}
                  <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0 text-[var(--primary)] mt-0.5">
                    {TYPE_ICONS[type] ?? <MoreHorizontal size={14} />}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="text-sm font-semibold truncate">{task.title}</h3>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Status badge */}
                      <Badge variant={statusCfg.variant}>
                        <span className="flex items-center gap-1">
                          {statusCfg.icon}
                          {statusCfg.label}
                        </span>
                      </Badge>

                      {/* Type badge */}
                      <Badge variant="default">
                        {type}
                      </Badge>

                      {/* Priority indicator */}
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_BG[priority]} ${PRIORITY_COLORS[priority]}`}>
                        <Flag size={10} />
                        {priority}
                      </span>

                      {/* Source */}
                      {task.source && task.source !== 'user_request' && (
                        <span className="text-[10px] text-[var(--muted)] px-2 py-0.5 rounded-full bg-white/5">
                          {task.source.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>

                    {/* Description preview */}
                    {task.description && (
                      <p className="text-xs text-[var(--muted)] mt-1.5 line-clamp-1">
                        {task.description}
                      </p>
                    )}
                  </div>

                  {/* Time ago */}
                  <div className="shrink-0 text-right">
                    <span className="text-xs text-[var(--muted)]">{timeAgo(task.createdAt)}</span>
                    {task.estimatedDurationMinutes && (
                      <p className="text-[10px] text-[var(--muted)] mt-0.5">
                        ~{task.estimatedDurationMinutes}m est.
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {/* Results count */}
          <p className="text-xs text-[var(--muted)] text-center pt-2">
            Showing {tasks.length} of {tasksQuery.data?.total ?? 0} tasks
          </p>
        </div>
      )}

      {/* Create Task Dialog */}
      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="New Task">
        <div className="space-y-4">
          <Input
            label="Title"
            placeholder="e.g., Research competitor pricing"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[var(--muted)]">Description</label>
            <textarea
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Describe what this task should accomplish..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm resize-none transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] placeholder:text-[var(--muted)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Type"
              value={newType}
              onChange={setNewType}
              options={TYPE_OPTIONS.filter((o) => o.value !== '')}
            />
            <Select
              label="Priority"
              value={newPriority}
              onChange={setNewPriority}
              options={PRIORITY_OPTIONS.filter((o) => o.value !== '')}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                createMutation.mutate({
                  title: newTitle.trim(),
                  description: newDescription.trim(),
                  type: newType,
                  priority: newPriority,
                })
              }
              loading={createMutation.isPending}
              disabled={!newTitle.trim()}
            >
              <Sparkles size={14} className="mr-2" />
              Create Task
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
