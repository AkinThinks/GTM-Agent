'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import Link from 'next/link';
import { Card, Button, StatusBadge } from '@/components/ui';

export default function AgentRunsPage() {
  const [page, setPage] = useState(0);
  const limit = 20;

  const runs = trpc.agentRuns.list.useQuery({ limit, offset: page * limit });

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Agent Runs</h2>

      <Card>
        {runs.isLoading ? (
          <p className="text-[var(--muted)]">Loading...</p>
        ) : runs.data?.runs.length === 0 ? (
          <p className="text-[var(--muted)]">No agent runs found.</p>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--muted)] border-b border-[var(--card-border)]">
                  <th className="pb-2">Run ID</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Input</th>
                  <th className="pb-2">Tokens</th>
                  <th className="pb-2">Tokens</th>
                  <th className="pb-2">Cost</th>
                  <th className="pb-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {runs.data?.runs.map((run) => (
                  <tr key={run.id} className="border-b border-[var(--card-border)] hover:bg-[var(--card)]">
                    <td className="py-3">
                      <Link href={`/dashboard/runs/${run.id}`} className="text-[var(--primary)] font-mono text-xs hover:underline">
                        {run.id.slice(0, 8)}...
                      </Link>
                    </td>
                    <td className="py-3">
                      <StatusBadge status={run.status} />
                    </td>
                    <td className="py-3 truncate max-w-xs">{run.input}</td>
                    <td className="py-3">{run.totalTokens ?? 0}</td>
                    <td className="py-3 font-mono text-xs">
                      {((run.promptTokens ?? 0) + (run.completionTokens ?? 0)).toLocaleString()}
                    </td>
                    <td className="py-3 font-mono text-xs">
                      ${((run.estimatedCostCents ?? 0) / 100).toFixed(4)}
                    </td>
                    <td className="py-3 text-[var(--muted)]">
                      {new Date(run.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-between items-center mt-4 pt-4 border-t border-[var(--card-border)]">
              <Button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                variant="outline"
                size="sm"
              >
                Previous
              </Button>
              <span className="text-sm text-[var(--muted)]">
                Page {page + 1} of {Math.ceil((runs.data?.total ?? 0) / limit)}
              </span>
              <Button
                onClick={() => setPage((p) => p + 1)}
                disabled={(page + 1) * limit >= (runs.data?.total ?? 0)}
                variant="outline"
                size="sm"
              >
                Next
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
