'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Skeleton } from '@/components/ui';
import { ChevronDown, ChevronUp } from 'lucide-react';

const STAGES = [
  { key: 'prospect', label: 'Prospects', color: '#94A3B8' },
  { key: 'engaged', label: 'Engaged', color: '#0EA5E9' },
  { key: 'replied', label: 'Replied', color: '#14B8A6' },
  { key: 'meeting', label: 'Meetings', color: '#6366F1' },
  { key: 'deal', label: 'Deals', color: '#A78BFA' },
];

export function PipelineFlow() {
  const stageCounts = trpc.pipeline.getStageCounts.useQuery();
  const [expandedStage, setExpandedStage] = useState<string | null>(null);

  const stageContacts = trpc.pipeline.getStageContacts.useQuery(
    { stage: expandedStage as any, limit: 5, offset: 0 },
    { enabled: !!expandedStage },
  );

  if (stageCounts.isLoading) {
    return (
      <Card>
        <Skeleton className="h-5 w-40 mb-4" />
        <div className="flex gap-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 flex-1" />
          ))}
        </div>
      </Card>
    );
  }

  const counts = stageCounts.data ?? {};
  const total = Object.values(counts).reduce((sum, c) => sum + (c as number), 0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
          Pipeline
        </h3>
        <span className="text-xs text-[var(--muted)]">{total} total contacts</span>
      </div>

      {/* Funnel visualization */}
      <div className="flex items-end gap-1.5">
        {STAGES.map((stage, i) => {
          const count = (counts as Record<string, number>)[stage.key] ?? 0;
          const isExpanded = expandedStage === stage.key;

          return (
            <button
              key={stage.key}
              onClick={() => setExpandedStage(isExpanded ? null : stage.key)}
              className="flex-1 group cursor-pointer"
            >
              <div className="text-center mb-2">
                <p className="text-lg font-bold" style={{ color: stage.color }}>{count}</p>
                <p className="text-[10px] text-[var(--muted)] font-medium">{stage.label}</p>
              </div>
              <div
                className="rounded-t-md transition-all group-hover:opacity-80"
                style={{
                  backgroundColor: stage.color,
                  height: `${Math.max(8, (count / Math.max(total, 1)) * 80)}px`,
                  opacity: isExpanded ? 1 : 0.7,
                }}
              />
              {/* Arrow between stages */}
              {i < STAGES.length - 1 && (
                <div className="absolute hidden" />
              )}
            </button>
          );
        })}
      </div>

      {/* Expanded stage contacts */}
      {expandedStage && (
        <div className="mt-4 pt-4 border-t border-[var(--card-border)]">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold">
              {STAGES.find((s) => s.key === expandedStage)?.label} contacts
            </h4>
            <button
              onClick={() => setExpandedStage(null)}
              className="text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
            >
              <ChevronUp size={14} />
            </button>
          </div>

          {stageContacts.isLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : (stageContacts.data?.items ?? []).length === 0 ? (
            <p className="text-xs text-[var(--muted)] py-2">No contacts in this stage yet.</p>
          ) : (
            <div className="space-y-1.5">
              {(stageContacts.data?.items ?? []).map((contact) => (
                <div key={contact.pipelineId} className="flex items-center justify-between py-1.5 px-2 rounded bg-white/[0.02] hover:bg-white/[0.04]">
                  <div>
                    <p className="text-xs font-medium">
                      {contact.firstName} {contact.lastName}
                    </p>
                    <p className="text-[10px] text-[var(--muted)]">
                      {contact.title}{contact.company ? ` at ${contact.company}` : ''}
                    </p>
                  </div>
                  <span className="text-[10px] text-[var(--muted)]">{contact.email}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
