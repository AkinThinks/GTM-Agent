'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, Select, EmptyState, Skeleton, Dialog } from '@/components/ui';
import { Shield, Check, X, AlertTriangle, Mail, UserPlus, Rocket, ChevronDown, ChevronUp } from 'lucide-react';

const TYPE_ICONS: Record<string, React.ReactNode> = {
  email_send: <Mail size={16} />,
  contact_add: <UserPlus size={16} />,
  campaign_launch: <Rocket size={16} />,
  crm_update: <UserPlus size={16} />,
  linkedin_message: <Mail size={16} />,
  content_publish: <Rocket size={16} />,
};

const URGENCY_VARIANTS: Record<string, 'error' | 'warning' | 'info'> = {
  high: 'error',
  medium: 'warning',
  low: 'info',
};

export default function ApprovalsPage() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [typeFilter, setTypeFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [denyDialogId, setDenyDialogId] = useState<string | null>(null);
  const [denyComment, setDenyComment] = useState('');

  const pendingCount = trpc.approvals.pendingCount.useQuery();
  const approvals = trpc.approvals.list.useQuery({
    status: statusFilter !== 'all' ? statusFilter as 'pending' | 'approved' | 'denied' | 'expired' : undefined,
    type: typeFilter !== 'all' ? typeFilter : undefined,
    urgency: urgencyFilter !== 'all' ? urgencyFilter as 'low' | 'medium' | 'high' : undefined,
    limit: 50,
    offset: 0,
  });

  const utils = trpc.useUtils();
  const approveMutation = trpc.approvals.approve.useMutation({
    onSuccess: () => {
      utils.approvals.list.invalidate();
      utils.approvals.pendingCount.invalidate();
    },
  });
  const denyMutation = trpc.approvals.deny.useMutation({
    onSuccess: () => {
      utils.approvals.list.invalidate();
      utils.approvals.pendingCount.invalidate();
      setDenyDialogId(null);
      setDenyComment('');
    },
  });
  const batchApproveMutation = trpc.approvals.batchApprove.useMutation({
    onSuccess: () => {
      utils.approvals.list.invalidate();
      utils.approvals.pendingCount.invalidate();
      setSelectedIds(new Set());
    },
  });
  const batchDenyMutation = trpc.approvals.batchDeny.useMutation({
    onSuccess: () => {
      utils.approvals.list.invalidate();
      utils.approvals.pendingCount.invalidate();
      setSelectedIds(new Set());
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (!approvals.data?.items) return;
    if (selectedIds.size === approvals.data.items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(approvals.data.items.map((a) => a.id)));
    }
  };

  const items = approvals.data?.items ?? [];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
            Approval Queue
          </h2>
          {(pendingCount.data ?? 0) > 0 && (
            <Badge variant="warning">{pendingCount.data} pending</Badge>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="w-40">
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'pending', label: 'Pending' },
              { value: 'all', label: 'All' },
              { value: 'approved', label: 'Approved' },
              { value: 'denied', label: 'Denied' },
            ]}
          />
        </div>
        <div className="w-44">
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'email_send', label: 'Email Send' },
              { value: 'contact_add', label: 'Contact Add' },
              { value: 'campaign_launch', label: 'Campaign Launch' },
              { value: 'crm_update', label: 'CRM Update' },
              { value: 'linkedin_message', label: 'LinkedIn Message' },
              { value: 'content_publish', label: 'Content Publish' },
            ]}
          />
        </div>
        <div className="w-36">
          <Select
            value={urgencyFilter}
            onChange={setUrgencyFilter}
            options={[
              { value: 'all', label: 'All Urgency' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
          />
        </div>
      </div>

      {/* Batch Actions */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
          <span className="text-sm text-[var(--muted)]">{selectedIds.size} selected</span>
          <Button
            size="sm"
            onClick={() => batchApproveMutation.mutate({ ids: Array.from(selectedIds) })}
            loading={batchApproveMutation.isPending}
          >
            <Check size={14} className="mr-1" /> Approve All
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => batchDenyMutation.mutate({ ids: Array.from(selectedIds), comment: 'Batch denied' })}
            loading={batchDenyMutation.isPending}
          >
            <X size={14} className="mr-1" /> Deny All
          </Button>
        </div>
      )}

      {/* Approval List */}
      {approvals.isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-20 w-full" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Shield size={28} />}
          title="No pending approvals"
          description="When your agent needs approval for actions like sending emails or adding contacts, they'll appear here."
        />
      ) : (
        <div className="space-y-3">
          {/* Select all */}
          {statusFilter === 'pending' && items.length > 1 && (
            <button
              onClick={selectAll}
              className="text-xs text-[var(--primary)] hover:underline cursor-pointer mb-2"
            >
              {selectedIds.size === items.length ? 'Deselect all' : 'Select all'}
            </button>
          )}

          {items.map((approval) => {
            const isExpanded = expandedId === approval.id;
            const payload = approval.payload as Record<string, unknown> | null;

            return (
              <Card key={approval.id} padding="sm">
                <div className="flex items-start gap-3">
                  {/* Checkbox (only for pending) */}
                  {approval.status === 'pending' && (
                    <input
                      type="checkbox"
                      checked={selectedIds.has(approval.id)}
                      onChange={() => toggleSelect(approval.id)}
                      className="mt-1 cursor-pointer accent-[var(--primary)]"
                    />
                  )}

                  {/* Type Icon */}
                  <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0 text-[var(--primary)]">
                    {TYPE_ICONS[approval.type] ?? <AlertTriangle size={16} />}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold capitalize">
                        {approval.type.replace(/_/g, ' ')}
                      </span>
                      <Badge variant={URGENCY_VARIANTS[approval.urgency] ?? 'info'}>
                        {approval.urgency}
                      </Badge>
                      {approval.status !== 'pending' && (
                        <Badge variant={approval.status === 'approved' ? 'success' : 'error'}>
                          {approval.status}
                        </Badge>
                      )}
                    </div>

                    {/* Summary from payload */}
                    {payload && (
                      <p className="text-xs text-[var(--muted)] mt-1 truncate">
                        {payload['summary'] as string ?? payload['subject'] as string ?? JSON.stringify(payload).slice(0, 100)}
                      </p>
                    )}

                    {/* Expandable reasoning */}
                    {approval.reasoning && (
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : approval.id)}
                        className="flex items-center gap-1 text-xs text-[var(--primary)] mt-2 cursor-pointer hover:underline"
                      >
                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        {isExpanded ? 'Hide reasoning' : 'Show reasoning'}
                      </button>
                    )}
                    {isExpanded && approval.reasoning && (
                      <p className="text-xs text-[var(--muted)] mt-2 p-2 rounded bg-white/[0.03] border border-[var(--card-border)]">
                        {approval.reasoning}
                      </p>
                    )}

                    {/* Timestamp */}
                    <p className="text-[10px] text-[var(--muted)] mt-2">
                      {new Date(approval.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {/* Action Buttons (only for pending) */}
                  {approval.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        onClick={() => approveMutation.mutate({ id: approval.id })}
                        loading={approveMutation.isPending}
                      >
                        <Check size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDenyDialogId(approval.id)}
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Deny Dialog */}
      <Dialog
        open={!!denyDialogId}
        onClose={() => { setDenyDialogId(null); setDenyComment(''); }}
        title="Deny Approval"
      >
        <p className="text-sm text-[var(--muted)] mb-4">
          Please provide a reason for denying this action.
        </p>
        <textarea
          value={denyComment}
          onChange={(e) => setDenyComment(e.target.value)}
          placeholder="Reason for denial..."
          className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm focus:outline-none focus:border-[var(--primary)] min-h-[80px] resize-none mb-4"
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => { setDenyDialogId(null); setDenyComment(''); }}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (denyDialogId) {
                denyMutation.mutate({ id: denyDialogId, comment: denyComment || 'Denied' });
              }
            }}
            loading={denyMutation.isPending}
            disabled={!denyComment.trim()}
          >
            Deny
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
