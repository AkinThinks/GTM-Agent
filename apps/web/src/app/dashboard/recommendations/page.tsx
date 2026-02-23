'use client';

import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, SkeletonCard, EmptyState, useToast } from '@/components/ui';
import { Lightbulb, ExternalLink, Sparkles } from 'lucide-react';
import Link from 'next/link';

// ─── Helpers ──────────────────────────────────────────────────────────

function formatCategory(cat: string): string {
  return cat
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function triggerLabel(trigger: string): string {
  switch (trigger) {
    case 'workflow_gap':
      return 'Workflow gap detected';
    case 'usage_pattern':
      return 'Based on your usage patterns';
    case 'agent_suggestion':
      return 'Suggested by your agent';
    case 'category_missing':
      return 'Missing tool category';
    case 'performance':
      return 'Performance improvement opportunity';
    default:
      return trigger
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
  }
}

// ─── Page ─────────────────────────────────────────────────────────────

export default function RecommendationsPage() {
  const { toast } = useToast();
  const utils = trpc.useUtils();

  const recsQuery = trpc.marketplace.getRecommendations.useQuery(
    { limit: 50, offset: 0 },
    { retry: false },
  );

  const dismissMutation = trpc.marketplace.dismissRecommendation.useMutation({
    onSuccess: () => {
      utils.marketplace.getRecommendations.invalidate();
      toast('success', 'Recommendation dismissed');
    },
    onError: () => {
      toast('error', 'Failed to dismiss recommendation');
    },
  });

  const recommendations = recsQuery.data?.recommendations ?? [];
  const pendingRecs = recommendations.filter((r) => r.outcome === 'pending');
  const hasError = recsQuery.isError;
  const isLoading = recsQuery.isLoading;

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <h2
            className="text-2xl font-bold"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Recommendations
          </h2>
          <Sparkles size={20} className="text-[var(--primary)]" />
        </div>
        <p className="text-sm text-[var(--muted)] mt-1">
          AI-suggested tools and integrations for your workflow
        </p>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : hasError || pendingRecs.length === 0 ? (
        <EmptyState
          icon={<Lightbulb size={28} />}
          title="No recommendations yet"
          description="As your agent learns your workflow, personalized suggestions will appear here. Keep using your tools and the agent will identify opportunities."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pendingRecs.map((rec) => {
            const alternatives = (rec.alternatives ?? []) as Array<{
              name?: string;
              slug?: string;
              description?: string;
            }>;

            return (
              <Card key={rec.id} padding="md">
                {/* Trigger reason */}
                <div className="flex items-start gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Lightbulb size={16} className="text-[var(--primary)]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--primary)] uppercase tracking-wider">
                      {triggerLabel(rec.trigger)}
                    </p>
                    {rec.triggerDetails && (
                      <p className="text-sm text-[var(--muted)] mt-1 leading-relaxed">
                        {rec.triggerDetails}
                      </p>
                    )}
                  </div>
                </div>

                {/* Recommended tool info -- from the listing */}
                <div className="rounded-lg border border-[var(--card-border)] bg-white/[0.02] p-4 mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-sm">Recommended Tool</h4>
                    <Link
                      href="/dashboard/marketplace"
                      className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1"
                    >
                      View in Marketplace
                      <ExternalLink size={10} />
                    </Link>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    Listing ID: {rec.listingId.slice(0, 8)}...
                  </p>
                </div>

                {/* Alternatives */}
                {alternatives.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider mb-2">
                      Alternatives
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {alternatives.map((alt, i) => (
                        <div
                          key={i}
                          className="px-3 py-1.5 rounded-lg border border-[var(--card-border)] bg-white/[0.02] text-xs"
                        >
                          {alt.name ?? `Option ${i + 1}`}
                          {alt.description && (
                            <span className="text-[var(--muted)] ml-1">
                              - {alt.description}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-3 pt-3 border-t border-[var(--card-border)]">
                  <Link href="/dashboard/marketplace">
                    <Button size="sm">Adopt</Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => dismissMutation.mutate({ id: rec.id })}
                    loading={
                      dismissMutation.isPending &&
                      dismissMutation.variables?.id === rec.id
                    }
                  >
                    Dismiss
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dismissed section */}
      {recommendations.filter((r) => r.outcome === 'dismissed').length > 0 && (
        <div className="mt-10">
          <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">
            Dismissed ({recommendations.filter((r) => r.outcome === 'dismissed').length})
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 opacity-60">
            {recommendations
              .filter((r) => r.outcome === 'dismissed')
              .map((rec) => (
                <Card key={rec.id} padding="sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lightbulb size={14} className="text-[var(--muted)]" />
                      <span className="text-xs text-[var(--muted)]">
                        {triggerLabel(rec.trigger)}
                      </span>
                    </div>
                    <Badge variant="default">Dismissed</Badge>
                  </div>
                </Card>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
