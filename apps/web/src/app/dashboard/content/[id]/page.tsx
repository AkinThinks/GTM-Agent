'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Calendar, Globe, User, Wrench,
  ExternalLink, BarChart3, Trash2, CheckCircle2, Archive,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Button, Skeleton, Dialog, useToast } from '@/components/ui';

// ─── Helpers ────────────────────────────────────────────────────────

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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

function formatTypeLabel(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getTypeBadgeVariant(type: string): 'info' | 'success' | 'warning' | 'default' {
  switch (type) {
    case 'blog_post': return 'info';
    case 'social_post': return 'success';
    case 'email_copy': return 'warning';
    case 'landing_page': return 'info';
    case 'ad_copy': return 'warning';
    case 'video_script': return 'success';
    case 'case_study': return 'info';
    default: return 'default';
  }
}

function getStatusBadgeVariant(status: string): 'success' | 'warning' | 'info' | 'error' | 'default' {
  switch (status) {
    case 'draft': return 'default';
    case 'review': return 'warning';
    case 'approved': return 'info';
    case 'published': return 'success';
    case 'archived': return 'error';
    default: return 'default';
  }
}

// ─── Page Component ─────────────────────────────────────────────────

export default function ContentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const contentQuery = trpc.content.get.useQuery({ id });
  const utils = trpc.useUtils();

  const updateMutation = trpc.content.update.useMutation({
    onSuccess: () => {
      toast('success', 'Content updated');
      contentQuery.refetch();
    },
    onError: () => {
      toast('error', 'Failed to update content');
    },
  });

  const deleteMutation = trpc.content.delete.useMutation({
    onSuccess: () => {
      toast('success', 'Content deleted');
      utils.content.list.invalidate();
      router.push('/dashboard/content');
    },
    onError: () => {
      toast('error', 'Failed to delete content');
    },
  });

  // Loading skeleton
  if (contentQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <Skeleton className="h-5 w-32 mb-4" />
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <Skeleton className="h-5 w-24 mb-4" />
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full mb-3" />
              ))}
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const content = contentQuery.data;

  if (!content) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/content"
          className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Content Library
        </Link>
        <Card>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <h3 className="text-lg font-semibold mb-2">Content not found</h3>
            <p className="text-sm text-[var(--muted)]">
              This content piece may have been deleted or you don&apos;t have access.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const metrics = content.performanceMetrics as Record<string, unknown> | null;
  const hasMetrics = content.status === 'published' && metrics && Object.keys(metrics).length > 0;
  const sourceFiles = content.sourceFiles as string[] | null;
  const versions = content.versions as Array<Record<string, unknown>> | null;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/dashboard/content"
        className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
      >
        <ArrowLeft size={16} />
        Back to Content Library
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight mb-2"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            {content.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={getTypeBadgeVariant(content.contentType)}>
              {formatTypeLabel(content.contentType)}
            </Badge>
            <Badge variant={getStatusBadgeVariant(content.status)}>
              {content.status}
            </Badge>
            {content.platform && (
              <Badge variant="default">{content.platform}</Badge>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {(content.status === 'draft' || content.status === 'review') && (
            <Button
              size="sm"
              onClick={() =>
                updateMutation.mutate({ id: content.id, status: 'approved' })
              }
              loading={updateMutation.isPending}
            >
              <CheckCircle2 size={14} className="mr-1.5" />
              Approve
            </Button>
          )}
          {content.status === 'published' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                updateMutation.mutate({ id: content.id, status: 'archived' })
              }
              loading={updateMutation.isPending}
            >
              <Archive size={14} className="mr-1.5" />
              Archive
            </Button>
          )}
          <Button
            variant="danger"
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 size={14} className="mr-1.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: body + performance */}
        <div className="lg:col-span-2 space-y-6">
          {/* Body */}
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Content Body</h2>
            <pre className="bg-[#0a0d1a] border border-white/[0.08] rounded-lg p-5 overflow-x-auto text-sm text-[var(--foreground)] font-sans leading-relaxed whitespace-pre-wrap break-words">
              {content.body}
            </pre>
          </Card>

          {/* Performance metrics */}
          {hasMetrics && (
            <Card>
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 size={16} className="text-[var(--primary)]" />
                <h2 className="text-sm font-semibold text-[var(--foreground)]">
                  Performance Metrics
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {Object.entries(metrics!).map(([key, value]) => (
                  <div
                    key={key}
                    className="bg-white/[0.04] rounded-lg p-4 border border-white/[0.06]"
                  >
                    <p className="text-xs text-[var(--muted)] mb-1">
                      {key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                    </p>
                    <p className="text-xl font-bold text-[var(--foreground)]">
                      {typeof value === 'number'
                        ? value.toLocaleString()
                        : String(value)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Versions */}
          {versions && versions.length > 0 && (
            <Card>
              <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">
                Version History
              </h2>
              <div className="space-y-3">
                {versions.map((version, idx) => (
                  <div
                    key={idx}
                    className="border border-white/[0.06] rounded-lg p-3"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-[var(--foreground)]">
                        Version {versions.length - idx}
                      </span>
                      {version.date != null && (
                        <span className="text-[10px] text-[var(--muted)]">
                          {formatDateTime(version.date as string)}
                        </span>
                      )}
                    </div>
                    {version.note != null && (
                      <p className="text-xs text-[var(--muted)]">
                        {String(version.note)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right column: metadata */}
        <div className="space-y-6">
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Details</h2>
            <div className="space-y-4">
              {/* Target audience */}
              {content.targetAudience && (
                <div className="flex items-start gap-3">
                  <User size={16} className="text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[var(--muted)]">Target Audience</p>
                    <p className="text-sm text-[var(--foreground)]">
                      {content.targetAudience}
                    </p>
                  </div>
                </div>
              )}

              {/* Created with tool */}
              {content.createdWithTool && (
                <div className="flex items-start gap-3">
                  <Wrench size={16} className="text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[var(--muted)]">Created With</p>
                    <p className="text-sm text-[var(--foreground)]">
                      {content.createdWithTool}
                    </p>
                  </div>
                </div>
              )}

              {/* Published URL */}
              {content.publishedUrl && (
                <div className="flex items-start gap-3">
                  <ExternalLink size={16} className="text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[var(--muted)]">Published URL</p>
                    <a
                      href={content.publishedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[var(--primary)] hover:underline break-all"
                    >
                      {content.publishedUrl}
                    </a>
                  </div>
                </div>
              )}

              {/* Published at */}
              {content.publishedAt && (
                <div className="flex items-start gap-3">
                  <Globe size={16} className="text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[var(--muted)]">Published</p>
                    <p className="text-sm text-[var(--foreground)]">
                      {formatDateTime(content.publishedAt)}
                    </p>
                  </div>
                </div>
              )}

              {/* Creation date */}
              <div className="flex items-start gap-3">
                <Calendar size={16} className="text-[var(--muted)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[var(--muted)]">Created</p>
                  <p className="text-sm text-[var(--foreground)]">
                    {formatDateTime(content.createdAt)}
                  </p>
                </div>
              </div>

              {/* Updated date */}
              {content.updatedAt && content.updatedAt !== content.createdAt && (
                <div className="flex items-start gap-3">
                  <Calendar size={16} className="text-[var(--muted)] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-[var(--muted)]">Last Updated</p>
                    <p className="text-sm text-[var(--foreground)]">
                      {formatDateTime(content.updatedAt)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Source files */}
          {sourceFiles && sourceFiles.length > 0 && (
            <Card>
              <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">
                Source Files
              </h2>
              <ul className="space-y-2">
                {sourceFiles.map((file, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-[var(--muted)] bg-white/[0.04] rounded-md px-3 py-2 break-all"
                  >
                    {file}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {/* Delete confirmation dialog */}
      <Dialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        title="Delete Content"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">
            Are you sure you want to delete &ldquo;{content.title}&rdquo;? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate({ id: content.id })}
            >
              <Trash2 size={14} className="mr-1.5" />
              Delete
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
