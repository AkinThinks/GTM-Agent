'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, StatCard, SkeletonCard, Skeleton, Tabs } from '@/components/ui';

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const usage = trpc.analytics.usage.useQuery({});
  const dailyRuns = trpc.analytics.dailyRuns.useQuery({ days });
  const topTools = trpc.analytics.topTools.useQuery();

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold">Analytics</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Track what your agent is doing — leads found, content created, outreach sent</p>
        </div>
        <Tabs
          tabs={[
            { id: '7', label: '7 days' },
            { id: '30', label: '30 days' },
            { id: '90', label: '90 days' },
          ]}
          activeTab={String(days)}
          onChange={(id) => setDays(Number(id))}
        />
      </div>

      {/* Usage Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {usage.isLoading ? (
          <>{[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}</>
        ) : (
          <>
            <StatCard label="Agent Actions" value={usage.data?.runs.total ?? 0} />
            <StatCard label="AI Tokens Used" value={((usage.data?.runs.totalTokens ?? 0) / 1000).toFixed(0) + 'k'} sub={`${((usage.data?.runs.promptTokens ?? 0) / 1000).toFixed(0)}k prompt / ${((usage.data?.runs.completionTokens ?? 0) / 1000).toFixed(0)}k completion`} />
            <StatCard label="Agent Cost" value={`$${((usage.data?.runs.totalCostCents ?? 0) / 100).toFixed(2)}`} />
            <StatCard label="Contacts" value={usage.data?.contacts ?? 0} sub={`${usage.data?.connectedIntegrations ?? 0} integrations`} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Runs Chart */}
        <Card className="lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Daily Runs</h3>
          {dailyRuns.isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : dailyRuns.data?.length === 0 ? (
            <p className="text-[var(--muted)] text-sm text-center py-16">No data for this period</p>
          ) : (
            <div className="space-y-2">
              {aggregateDailyData(dailyRuns.data ?? []).slice(-14).map((row) => (
                <div key={row.date} className="flex items-center gap-3 text-sm">
                  <span className="w-20 text-[var(--muted)] text-xs shrink-0">{row.date.slice(5)}</span>
                  <div className="flex-1 flex gap-0.5 h-5">
                    {row.completed > 0 && (
                      <div
                        className="bg-emerald-500/40 rounded-sm"
                        style={{ width: `${(row.completed / row.total) * 100}%` }}
                        title={`${row.completed} completed`}
                      />
                    )}
                    {row.failed > 0 && (
                      <div
                        className="bg-red-500/40 rounded-sm"
                        style={{ width: `${(row.failed / row.total) * 100}%` }}
                        title={`${row.failed} failed`}
                      />
                    )}
                    {row.other > 0 && (
                      <div
                        className="bg-amber-500/40 rounded-sm"
                        style={{ width: `${(row.other / row.total) * 100}%` }}
                        title={`${row.other} other`}
                      />
                    )}
                  </div>
                  <span className="w-8 text-right text-xs font-mono">{row.total}</span>
                </div>
              ))}
              <div className="flex items-center gap-4 text-xs text-[var(--muted)] mt-4 pt-4 border-t border-[var(--card-border)]">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500/40" /> Completed</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-red-500/40" /> Failed</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-500/40" /> Other</span>
              </div>
            </div>
          )}
        </Card>

        {/* Top Tools */}
        <Card>
          <h3 className="text-lg font-semibold mb-4">Top Tools</h3>
          {topTools.isLoading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : topTools.data?.length === 0 ? (
            <p className="text-[var(--muted)] text-sm text-center py-8">No tool usage yet</p>
          ) : (
            <div className="space-y-3">
              {topTools.data?.map((tool, i) => {
                const max = topTools.data?.[0]?.count ?? 1;
                return (
                  <div key={`${tool.toolId}-${tool.action}`}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="truncate">{tool.toolId} &middot; {tool.action}</span>
                      <span className="text-[var(--muted)] text-xs ml-2">{tool.count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--card-border)]">
                      <div className="h-full rounded-full bg-indigo-500/60" style={{ width: `${(tool.count / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function aggregateDailyData(rows: Array<{ date: string; count: number; status: string }>) {
  const map = new Map<string, { date: string; completed: number; failed: number; other: number; total: number }>();
  for (const row of rows) {
    const entry = map.get(row.date) ?? { date: row.date, completed: 0, failed: 0, other: 0, total: 0 };
    if (row.status === 'completed') entry.completed += row.count;
    else if (row.status === 'failed') entry.failed += row.count;
    else entry.other += row.count;
    entry.total += row.count;
    map.set(row.date, entry);
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}
