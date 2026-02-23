'use client';

import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import Link from 'next/link';

export default function AgentRunDetailPage() {
  const params = useParams();
  const runId = params.id as string;
  const run = trpc.agentRuns.get.useQuery({ id: runId });

  if (run.isLoading) {
    return <p className="text-[var(--muted)]">Loading run details...</p>;
  }

  if (!run.data) {
    return <p className="text-[var(--error)]">Run not found.</p>;
  }

  const data = run.data;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/dashboard/runs" className="text-[var(--primary)] hover:underline text-sm">&larr; Back to Runs</Link>
        <h2 className="text-2xl font-bold">Run {data.id.slice(0, 8)}...</h2>
        <StatusBadge status={data.status} />
      </div>

      {/* Run Info */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="card">
          <h3 className="text-sm text-[var(--muted)] mb-1">Input</h3>
          <p>{data.input}</p>
        </div>
        <div className="card">
          <h3 className="text-sm text-[var(--muted)] mb-1">Output</h3>
          <p>{data.output ?? 'No output yet'}</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card text-center">
          <p className="text-sm text-[var(--muted)]">Total Tokens</p>
          <p className="text-xl font-bold">{(data.totalTokens ?? 0).toLocaleString()}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-[var(--muted)]">Prompt Tokens</p>
          <p className="text-xl font-bold">{(data.promptTokens ?? 0).toLocaleString()}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-[var(--muted)]">Completion Tokens</p>
          <p className="text-xl font-bold">{(data.completionTokens ?? 0).toLocaleString()}</p>
        </div>
        <div className="card text-center">
          <p className="text-sm text-[var(--muted)]">Cost</p>
          <p className="text-xl font-bold">${((data.estimatedCostCents ?? 0) / 100).toFixed(4)}</p>
        </div>
      </div>

      {/* Steps Timeline */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Execution Steps</h3>
        {data.steps?.length === 0 ? (
          <p className="text-[var(--muted)]">No steps recorded.</p>
        ) : (
          <div className="space-y-3">
            {data.steps?.map((step, i) => (
              <div key={step.id} className="flex gap-4 p-3 rounded-lg bg-[var(--background)]">
                <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-[var(--primary)]">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between">
                    <span className="font-medium">{step.toolId ?? 'Reasoning'}</span>
                    <StatusBadge status={step.status} />
                  </div>
                  <p className="text-sm text-[var(--muted)] mt-1">{step.action}</p>
                  {step.error && (
                    <p className="text-sm text-[var(--error)] mt-1">{step.error}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {data.error && (
        <div className="card mt-4 border-[var(--error)]">
          <h3 className="text-lg font-semibold text-[var(--error)] mb-2">Error</h3>
          <pre className="text-sm whitespace-pre-wrap">{data.error}</pre>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const className =
    status === 'completed' ? 'badge-success' : status === 'failed' ? 'badge-error' : 'badge-warning';
  return <span className={className}>{status}</span>;
}
