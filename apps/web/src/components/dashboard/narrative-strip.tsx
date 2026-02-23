'use client';

import { trpc } from '@/lib/trpc/client';
import { Card, Skeleton } from '@/components/ui';
import { Sparkles } from 'lucide-react';

export function NarrativeStrip() {
  const briefing = trpc.briefings.getLatest.useQuery();

  if (briefing.isLoading) {
    return (
      <Card>
        <Skeleton className="h-5 w-3/4 mb-2" />
        <Skeleton className="h-4 w-full mb-1" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
    );
  }

  const content = briefing.data?.content as {
    narrative?: string;
    highlights?: Array<{ type: string; text: string }>;
  } | null;

  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
          <Sparkles size={18} className="text-[var(--primary)]" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold mb-1" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
            Morning Briefing
          </h3>
          {content?.narrative ? (
            <>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{content.narrative}</p>
              {content.highlights && content.highlights.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {content.highlights.slice(0, 3).map((h, i) => (
                    <span
                      key={i}
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        h.type === 'win'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : h.type === 'risk'
                            ? 'bg-red-500/10 text-red-400'
                            : h.type === 'opportunity'
                              ? 'bg-blue-500/10 text-blue-400'
                              : 'bg-white/10 text-[var(--muted)]'
                      }`}
                    >
                      {h.text}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Your GTM agent is getting started. Complete onboarding and run your first campaign to see insights here.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
