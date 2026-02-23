'use client';

import { use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Calendar, Link2, ExternalLink, User, Zap,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Skeleton } from '@/components/ui';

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
    case 'competitor_analysis': return 'warning';
    case 'market_research': return 'info';
    case 'prospect_research': return 'success';
    case 'industry_report': return 'info';
    case 'icp_analysis': return 'success';
    default: return 'default';
  }
}

function formatSectionKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Page Component ─────────────────────────────────────────────────

export default function ResearchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const reportQuery = trpc.research.get.useQuery({ id });

  // Loading skeleton
  if (reportQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-96" />
        <div className="space-y-6">
          <Card>
            <Skeleton className="h-5 w-24 mb-4" />
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          </Card>
          <Card>
            <Skeleton className="h-5 w-32 mb-4" />
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const report = reportQuery.data;

  if (!report) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/research"
          className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Research Library
        </Link>
        <Card>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <h3 className="text-lg font-semibold mb-2">Report not found</h3>
            <p className="text-sm text-[var(--muted)]">
              This research report may have been deleted or you don&apos;t have access.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const fullReport = report.fullReport as Record<string, unknown> | null;
  const sources = report.sources as Array<{ url?: string; title?: string; description?: string }> | null;
  const hasFullReport = fullReport && Object.keys(fullReport).length > 0;
  const hasSources = sources && sources.length > 0;

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/dashboard/research"
        className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
      >
        <ArrowLeft size={16} />
        Back to Research Library
      </Link>

      {/* Header */}
      <div>
        <h1
          className="text-2xl font-bold tracking-tight mb-2"
          style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
        >
          {report.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={getTypeBadgeVariant(report.reportType)}>
            {formatTypeLabel(report.reportType)}
          </Badge>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
            <Calendar size={12} />
            {formatDate(report.createdAt)}
          </span>
          {report.updatedAt && report.updatedAt !== report.createdAt && (
            <span className="text-xs text-[var(--muted)]">
              (Updated {formatDate(report.updatedAt)})
            </span>
          )}
        </div>
      </div>

      {/* Summary */}
      <Card>
        <h2 className="text-sm font-semibold mb-3 text-[var(--foreground)]">Summary</h2>
        <p className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-wrap">
          {report.summary}
        </p>
      </Card>

      {/* Full report sections */}
      {hasFullReport && (
        <Card>
          <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Full Report</h2>
          <div className="space-y-6">
            {Object.entries(fullReport!).map(([key, value]) => (
              <div key={key}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)] mb-2">
                  {formatSectionKey(key)}
                </h3>
                <div className="bg-[#0a0d1a] border border-white/[0.08] rounded-lg p-4">
                  {typeof value === 'string' ? (
                    <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">
                      {value}
                    </p>
                  ) : Array.isArray(value) ? (
                    <ul className="space-y-2">
                      {value.map((item, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-[var(--foreground)] leading-relaxed flex gap-2"
                        >
                          <span className="text-[var(--primary)] shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="whitespace-pre-wrap">
                            {typeof item === 'string'
                              ? item
                              : JSON.stringify(item, null, 2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : typeof value === 'object' && value !== null ? (
                    <pre className="text-xs text-emerald-400 font-mono leading-relaxed overflow-x-auto">
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-sm text-[var(--foreground)]">
                      {String(value)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Sources */}
      {hasSources && (
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Link2 size={16} className="text-[var(--primary)]" />
            <h2 className="text-sm font-semibold text-[var(--foreground)]">
              Sources ({sources!.length})
            </h2>
          </div>
          <ol className="space-y-3">
            {sources!.map((source, idx) => (
              <li
                key={idx}
                className="flex gap-3 border border-white/[0.06] rounded-lg p-3"
              >
                <span className="text-xs font-semibold text-[var(--primary)] shrink-0 mt-0.5">
                  {idx + 1}.
                </span>
                <div className="min-w-0 flex-1">
                  {source.title && (
                    <p className="text-sm font-medium text-[var(--foreground)] mb-0.5">
                      {source.title}
                    </p>
                  )}
                  {source.description && (
                    <p className="text-xs text-[var(--muted)] mb-1 leading-relaxed">
                      {source.description}
                    </p>
                  )}
                  {source.url && (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[var(--primary)] hover:underline break-all"
                    >
                      <ExternalLink size={10} className="shrink-0" />
                      {source.url}
                    </a>
                  )}
                  {/* Handle sources that are just strings or other shapes */}
                  {!source.title && !source.url && !source.description && (
                    <p className="text-xs text-[var(--muted)]">
                      {typeof source === 'string'
                        ? source
                        : JSON.stringify(source)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {/* Related links */}
      {(report.relatedContactId || report.relatedTaskId) && (
        <Card>
          <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Related</h2>
          <div className="flex flex-wrap gap-3">
            {report.relatedContactId && (
              <Link
                href={`/dashboard/contacts`}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--card-border)] text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--primary)]/50 transition-colors"
              >
                <User size={14} />
                View Related Contact
              </Link>
            )}
            {report.relatedTaskId && (
              <Link
                href={`/dashboard/runs`}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--card-border)] text-sm text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--primary)]/50 transition-colors"
              >
                <Zap size={14} />
                View Related Task
              </Link>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
