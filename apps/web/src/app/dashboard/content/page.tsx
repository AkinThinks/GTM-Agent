'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import {
  Card, Button, Badge, Select, Skeleton, EmptyState,
} from '@/components/ui';

// ─── Constants ──────────────────────────────────────────────────────

const CONTENT_TYPES = [
  { key: '', label: 'All Types' },
  { key: 'blog_post', label: 'Blog Post' },
  { key: 'social_post', label: 'Social Post' },
  { key: 'email_copy', label: 'Email Copy' },
  { key: 'landing_page', label: 'Landing Page' },
  { key: 'ad_copy', label: 'Ad Copy' },
  { key: 'video_script', label: 'Video Script' },
  { key: 'case_study', label: 'Case Study' },
] as const;

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'draft', label: 'Draft' },
  { value: 'review', label: 'Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

const PLATFORM_OPTIONS = [
  { value: '', label: 'All Platforms' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'twitter', label: 'Twitter / X' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'blog', label: 'Blog' },
  { value: 'email', label: 'Email' },
  { value: 'website', label: 'Website' },
];

// ─── Helpers ────────────────────────────────────────────────────────

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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

function formatTypeLabel(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Page Component ─────────────────────────────────────────────────

export default function ContentLibraryPage() {
  const router = useRouter();
  const [contentType, setContentType] = useState('');
  const [status, setStatus] = useState('');
  const [platform, setPlatform] = useState('');
  const [page, setPage] = useState(0);
  const limit = 20;

  const contentQuery = trpc.content.list.useQuery({
    limit,
    offset: page * limit,
    contentType: contentType || undefined,
    status: status || undefined,
    platform: platform || undefined,
  });

  const items = contentQuery.data?.items ?? [];
  const total = contentQuery.data?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Content Library
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Content created by your agent — review, approve, and publish
          </p>
        </div>
      </div>

      {/* Filter bar: type pills + status + platform dropdowns */}
      <div className="space-y-4">
        {/* Content type pills */}
        <div className="flex flex-wrap gap-2">
          {CONTENT_TYPES.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setContentType(t.key);
                setPage(0);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer border ${
                contentType === t.key
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'bg-[var(--card)] text-[var(--muted)] border-[var(--card-border)] hover:text-[var(--foreground)] hover:border-[var(--foreground)]/30'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Dropdowns row */}
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-44">
            <Select
              label="Status"
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(0);
              }}
              options={STATUS_OPTIONS}
            />
          </div>
          <div className="w-44">
            <Select
              label="Platform"
              value={platform}
              onChange={(v) => {
                setPlatform(v);
                setPage(0);
              }}
              options={PLATFORM_OPTIONS}
            />
          </div>
          {(contentType || status || platform) && (
            <button
              onClick={() => {
                setContentType('');
                setStatus('');
                setPlatform('');
                setPage(0);
              }}
              className="text-xs text-[var(--primary)] hover:underline cursor-pointer pb-2.5"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Content grid */}
      {contentQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-2/3 mb-3" />
              <Skeleton className="h-3 w-1/3 mb-4" />
              <Skeleton className="h-16 w-full mb-3" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} />}
          title="No content yet"
          description="Your agent creates content automatically. Check back after it starts working on your campaigns."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <Card
                key={item.id}
                hover
                onClick={() => router.push(`/dashboard/content/${item.id}`)}
              >
                {/* Title */}
                <h3 className="font-semibold text-[var(--foreground)] truncate mb-2">
                  {item.title}
                </h3>

                {/* Badges row */}
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant={getTypeBadgeVariant(item.contentType)}>
                    {formatTypeLabel(item.contentType)}
                  </Badge>
                  {item.platform && (
                    <Badge variant="default">
                      {item.platform}
                    </Badge>
                  )}
                  <Badge variant={getStatusBadgeVariant(item.status)}>
                    {item.status}
                  </Badge>
                </div>

                {/* Body preview */}
                {item.body && (
                  <p className="text-xs text-[var(--muted)] leading-relaxed mb-3 line-clamp-3">
                    {item.body.length > 120
                      ? `${item.body.slice(0, 120)}...`
                      : item.body}
                  </p>
                )}

                {/* Date */}
                <p className="text-[10px] text-[var(--muted)]">
                  Created {formatDate(item.createdAt)}
                </p>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {total > limit && (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </Button>
              <span className="text-xs text-[var(--muted)]">
                Showing {page * limit + 1}–{Math.min((page + 1) * limit, total)} of {total}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * limit >= total}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}

          {/* Total count */}
          {total > 0 && total <= limit && (
            <p className="text-xs text-[var(--muted)] text-center pt-2">
              Showing {items.length} of {total} content pieces
            </p>
          )}
        </>
      )}

    </div>
  );
}
