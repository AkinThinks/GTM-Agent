'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Link2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Skeleton, EmptyState } from '@/components/ui';

// ─── Constants ──────────────────────────────────────────────────────

const REPORT_TYPES = [
  { key: '', label: 'All Types' },
  { key: 'competitor_analysis', label: 'Competitor Analysis' },
  { key: 'market_research', label: 'Market Research' },
  { key: 'prospect_research', label: 'Prospect Research' },
  { key: 'industry_report', label: 'Industry Report' },
  { key: 'icp_analysis', label: 'ICP Analysis' },
] as const;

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
    case 'competitor_analysis': return 'warning';
    case 'market_research': return 'info';
    case 'prospect_research': return 'success';
    case 'industry_report': return 'info';
    case 'icp_analysis': return 'success';
    default: return 'default';
  }
}

function formatTypeLabel(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Page Component ─────────────────────────────────────────────────

export default function ResearchLibraryPage() {
  const router = useRouter();
  const [reportType, setReportType] = useState('');
  const [page, setPage] = useState(0);
  const limit = 20;

  const researchQuery = trpc.research.list.useQuery({
    limit,
    offset: page * limit,
    reportType: reportType || undefined,
  });

  const items = researchQuery.data?.items ?? [];
  const total = researchQuery.data?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1
          className="text-2xl font-bold tracking-tight"
          style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
        >
          Research Library
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          AI-generated research reports and analysis
        </p>
      </div>

      {/* Report type pills */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setReportType(t.key);
              setPage(0);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer border ${
              reportType === t.key
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'bg-[var(--card)] text-[var(--muted)] border-[var(--card-border)] hover:text-[var(--foreground)] hover:border-[var(--foreground)]/30'
            }`}
          >
            {t.label}
          </button>
        ))}
        {reportType && (
          <button
            onClick={() => {
              setReportType('');
              setPage(0);
            }}
            className="text-xs text-[var(--primary)] hover:underline cursor-pointer self-center ml-1"
          >
            Clear
          </button>
        )}
      </div>

      {/* Research list */}
      {researchQuery.isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-5 w-2/3 mb-3" />
              <Skeleton className="h-3 w-1/4 mb-4" />
              <Skeleton className="h-12 w-full mb-3" />
              <Skeleton className="h-3 w-32" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={28} />}
          title="No research reports yet"
          description="Research reports will appear here when your agent conducts competitor analysis, market research, or prospect research."
        />
      ) : (
        <>
          <div className="space-y-4">
            {items.map((item) => {
              const sources = item.sources as Array<Record<string, unknown>> | null;
              const sourceCount = sources?.length ?? 0;

              return (
                <Card
                  key={item.id}
                  hover
                  onClick={() => router.push(`/dashboard/research/${item.id}`)}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      {/* Title + badge */}
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-semibold text-[var(--foreground)] truncate">
                          {item.title}
                        </h3>
                        <Badge variant={getTypeBadgeVariant(item.reportType)}>
                          {formatTypeLabel(item.reportType)}
                        </Badge>
                      </div>

                      {/* Summary preview */}
                      {item.summary && (
                        <p className="text-xs text-[var(--muted)] leading-relaxed mb-3 line-clamp-3">
                          {item.summary.length > 150
                            ? `${item.summary.slice(0, 150)}...`
                            : item.summary}
                        </p>
                      )}

                      {/* Footer: sources count + date */}
                      <div className="flex items-center gap-4 text-[10px] text-[var(--muted)]">
                        {sourceCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Link2 size={10} />
                            {sourceCount} source{sourceCount !== 1 ? 's' : ''}
                          </span>
                        )}
                        <span>{formatDate(item.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          {total > limit && (
            <div className="flex items-center justify-between pt-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--card-border)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Previous
              </button>
              <span className="text-xs text-[var(--muted)]">
                Showing {page * limit + 1}–{Math.min((page + 1) * limit, total)} of {total}
              </span>
              <button
                disabled={(page + 1) * limit >= total}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--card-border)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Next
              </button>
            </div>
          )}

          {/* Total count */}
          {total > 0 && total <= limit && (
            <p className="text-xs text-[var(--muted)] text-center pt-2">
              Showing {items.length} of {total} reports
            </p>
          )}
        </>
      )}
    </div>
  );
}
