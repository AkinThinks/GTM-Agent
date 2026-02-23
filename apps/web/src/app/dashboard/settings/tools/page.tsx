'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, Input, Select, Dialog, SkeletonCard, EmptyState, useToast } from '@/components/ui';
import { Wrench, Plus, Pencil, Trash2, ExternalLink } from 'lucide-react';

// ─── Constants ────────────────────────────────────────────────────────

const TOOL_CATEGORIES = [
  { value: 'design', label: 'Design' },
  { value: 'documents', label: 'Documents' },
  { value: 'spreadsheets', label: 'Spreadsheets' },
  { value: 'cms', label: 'CMS' },
  { value: 'social_scheduler', label: 'Social Scheduler' },
  { value: 'email_marketing', label: 'Email Marketing' },
  { value: 'crm', label: 'CRM' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'ads', label: 'Ads' },
  { value: 'payments', label: 'Payments' },
  { value: 'video', label: 'Video' },
  { value: 'project_management', label: 'Project Management' },
  { value: 'accounting', label: 'Accounting' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'communication', label: 'Communication' },
  { value: 'storage', label: 'Storage' },
  { value: 'automation', label: 'Automation' },
  { value: 'ai_tools', label: 'AI Tools' },
  { value: 'other', label: 'Other' },
];

const CATEGORY_FILTER_OPTIONS = [
  { value: '', label: 'All Categories' },
  ...TOOL_CATEGORIES,
];

const ACCESS_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'credentials_needed', label: 'Needs Credentials' },
  { value: 'not_logged_in', label: 'Not Logged In' },
  { value: 'agent_struggling', label: 'Agent Struggling' },
];

const ACCESS_STATUS_EDIT_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'credentials_needed', label: 'Needs Credentials' },
  { value: 'not_logged_in', label: 'Not Logged In' },
  { value: 'agent_struggling', label: 'Agent Struggling' },
];

// ─── Helpers ──────────────────────────────────────────────────────────

function formatCategory(cat: string): string {
  return cat
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function ProficiencyIndicator({ level }: { level: string }) {
  const levels = ['struggling', 'learning', 'comfortable', 'expert'];
  const idx = levels.indexOf(level);
  const colors = ['bg-red-400', 'bg-amber-400', 'bg-blue-400', 'bg-emerald-400'];
  return (
    <div className="flex items-center gap-1.5">
      {levels.map((l, i) => (
        <div
          key={l}
          className={`w-2 h-2 rounded-full ${i <= idx ? colors[idx] : 'bg-white/10'}`}
        />
      ))}
      <span className="text-xs text-[var(--muted)] ml-1 capitalize">{level}</span>
    </div>
  );
}

function AccessStatusIndicator({ status }: { status: string }) {
  switch (status) {
    case 'active':
      return (
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-xs text-emerald-400">Active</span>
        </div>
      );
    case 'credentials_needed':
      return (
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="text-xs text-amber-400">Needs credentials</span>
        </div>
      );
    case 'not_logged_in':
      return (
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-red-400" />
          <span className="text-xs text-red-400">Not logged in</span>
        </div>
      );
    case 'agent_struggling':
      return (
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-purple-400" />
          <span className="text-xs text-purple-400">Agent struggling</span>
        </div>
      );
    default:
      return (
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-white/20" />
          <span className="text-xs text-[var(--muted)]">{status}</span>
        </div>
      );
  }
}

// ─── Page ─────────────────────────────────────────────────────────────

export default function ToolStackPage() {
  const { toast } = useToast();
  const utils = trpc.useUtils();

  // ─── Filters
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // ─── Dialogs
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editToolId, setEditToolId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // ─── Add Tool form state
  const [newToolName, setNewToolName] = useState('');
  const [newToolUrl, setNewToolUrl] = useState('');
  const [newToolCategory, setNewToolCategory] = useState('other');
  const [newToolNotes, setNewToolNotes] = useState('');

  // ─── Edit Tool form state
  const [editUrl, setEditUrl] = useState('');
  const [editAccessStatus, setEditAccessStatus] = useState('active');
  const [editNotes, setEditNotes] = useState('');

  // ─── Queries
  const toolsByCategory = trpc.userTools.getByCategory.useQuery();
  const toolsList = trpc.userTools.list.useQuery({
    toolCategory: filterCategory || undefined,
    accessStatus: filterStatus || undefined,
  });

  // ─── Mutations
  const createTool = trpc.userTools.create.useMutation({
    onSuccess: () => {
      utils.userTools.getByCategory.invalidate();
      utils.userTools.list.invalidate();
      resetAddForm();
      setShowAddDialog(false);
      toast('success', 'Tool added successfully');
    },
    onError: () => {
      toast('error', 'Failed to add tool');
    },
  });

  const updateTool = trpc.userTools.update.useMutation({
    onSuccess: () => {
      utils.userTools.getByCategory.invalidate();
      utils.userTools.list.invalidate();
      setEditToolId(null);
      toast('success', 'Tool updated successfully');
    },
    onError: () => {
      toast('error', 'Failed to update tool');
    },
  });

  const deleteTool = trpc.userTools.delete.useMutation({
    onSuccess: () => {
      utils.userTools.getByCategory.invalidate();
      utils.userTools.list.invalidate();
      setDeleteConfirmId(null);
      toast('success', 'Tool deleted');
    },
    onError: () => {
      toast('error', 'Failed to delete tool');
    },
  });

  // ─── Helpers
  function resetAddForm() {
    setNewToolName('');
    setNewToolUrl('');
    setNewToolCategory('other');
    setNewToolNotes('');
  }

  function handleCreate() {
    if (!newToolName.trim()) return;
    createTool.mutate({
      toolName: newToolName.trim(),
      toolUrl: newToolUrl.trim() || undefined,
      toolCategory: newToolCategory,
      notes: newToolNotes.trim() || undefined,
    });
  }

  function openEditDialog(tool: {
    id: string;
    toolUrl: string | null;
    accessStatus: string;
    notes: string | null;
  }) {
    setEditToolId(tool.id);
    setEditUrl(tool.toolUrl ?? '');
    setEditAccessStatus(tool.accessStatus);
    setEditNotes(tool.notes ?? '');
  }

  function handleUpdate() {
    if (!editToolId) return;
    updateTool.mutate({
      id: editToolId,
      toolUrl: editUrl.trim() || undefined,
      accessStatus: editAccessStatus,
      notes: editNotes.trim() || undefined,
    });
  }

  function handleDelete() {
    if (!deleteConfirmId) return;
    deleteTool.mutate({ id: deleteConfirmId });
  }

  // ─── Determine which data to display
  const hasFilters = filterCategory || filterStatus;
  const isLoading = hasFilters ? toolsList.isLoading : toolsByCategory.isLoading;

  // When filtering, group filtered results by category
  const groupedTools: Record<string, Array<{
    id: string;
    toolName: string;
    toolUrl: string | null;
    toolCategory: string;
    accessStatus: string;
    agentProficiency: string;
    usageFrequency: string | null;
    addedBy: string | null;
    notes: string | null;
    firstUsedAt: Date | string | null;
    lastUsedAt: Date | string | null;
    createdAt: Date | string;
  }>> = {};

  if (hasFilters) {
    for (const tool of toolsList.data ?? []) {
      const cat = tool.toolCategory;
      if (!groupedTools[cat]) groupedTools[cat] = [];
      groupedTools[cat].push(tool as typeof groupedTools[string][number]);
    }
  } else {
    const data = toolsByCategory.data;
    if (data) {
      for (const [cat, tools] of Object.entries(data)) {
        groupedTools[cat] = tools as typeof groupedTools[string][number][];
      }
    }
  }

  const categoryKeys = Object.keys(groupedTools).sort();
  const totalTools = categoryKeys.reduce((sum, cat) => sum + groupedTools[cat].length, 0);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2
            className="text-2xl font-bold"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Tool Stack
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Manage the tools your agent uses across your workflow
          </p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus size={16} className="mr-2" />
          Add Tool
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="w-full sm:w-56">
          <Select
            value={filterCategory}
            onChange={setFilterCategory}
            options={CATEGORY_FILTER_OPTIONS}
          />
        </div>
        <div className="w-full sm:w-56">
          <Select
            value={filterStatus}
            onChange={setFilterStatus}
            options={ACCESS_STATUS_OPTIONS}
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : totalTools === 0 ? (
        <EmptyState
          icon={<Wrench size={28} />}
          title="No tools in your stack"
          description="Add the tools you use for sales, marketing, and operations. Your agent will learn to work with them."
          action={
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus size={16} className="mr-2" />
              Add Your First Tool
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {categoryKeys.map((cat) => (
            <div key={cat}>
              <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">
                {formatCategory(cat)} ({groupedTools[cat].length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {groupedTools[cat].map((tool) => (
                  <Card key={tool.id} padding="md">
                    <div className="flex items-start justify-between mb-3">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-semibold text-sm truncate">{tool.toolName}</h4>
                        {tool.toolUrl && (
                          <a
                            href={tool.toolUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1 mt-0.5 truncate max-w-[200px]"
                          >
                            <ExternalLink size={10} className="shrink-0" />
                            <span className="truncate">{tool.toolUrl.replace(/^https?:\/\//, '')}</span>
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <button
                          onClick={() => openEditDialog(tool)}
                          className="p-1.5 rounded-lg hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 cursor-pointer"
                          title="Edit tool"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(tool.id)}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted)] hover:text-red-400 transition-colors duration-200 cursor-pointer"
                          title="Delete tool"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Access Status */}
                    <div className="mb-2.5">
                      <AccessStatusIndicator status={tool.accessStatus} />
                    </div>

                    {/* Agent Proficiency */}
                    <div className="mb-2.5">
                      <ProficiencyIndicator level={tool.agentProficiency} />
                    </div>

                    {/* Usage frequency + notes */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {tool.usageFrequency && (
                        <Badge variant="default">{tool.usageFrequency}</Badge>
                      )}
                      {tool.addedBy && (
                        <span className="text-[10px] text-[var(--muted)]">
                          Added by {tool.addedBy}
                        </span>
                      )}
                    </div>

                    {tool.notes && (
                      <p className="text-xs text-[var(--muted)] mt-2 leading-relaxed line-clamp-2">
                        {tool.notes}
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── Add Tool Dialog ──────────────────────────────────────── */}
      <Dialog
        open={showAddDialog}
        onClose={() => {
          setShowAddDialog(false);
          resetAddForm();
        }}
        title="Add Tool"
      >
        <div className="space-y-4">
          <Input
            label="Tool Name"
            placeholder="e.g., Figma, Notion, HubSpot"
            value={newToolName}
            onChange={(e) => setNewToolName(e.target.value)}
          />
          <Input
            label="URL (optional)"
            placeholder="https://app.example.com"
            value={newToolUrl}
            onChange={(e) => setNewToolUrl(e.target.value)}
          />
          <Select
            label="Category"
            value={newToolCategory}
            onChange={setNewToolCategory}
            options={TOOL_CATEGORIES}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[var(--muted)]">Notes (optional)</label>
            <textarea
              className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] resize-none"
              rows={3}
              placeholder="Any notes about how you use this tool..."
              value={newToolNotes}
              onChange={(e) => setNewToolNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button
              variant="ghost"
              onClick={() => {
                setShowAddDialog(false);
                resetAddForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              loading={createTool.isPending}
              disabled={!newToolName.trim()}
            >
              Create
            </Button>
          </div>
        </div>
      </Dialog>

      {/* ─── Edit Tool Dialog ─────────────────────────────────────── */}
      <Dialog
        open={!!editToolId}
        onClose={() => setEditToolId(null)}
        title="Edit Tool"
      >
        <div className="space-y-4">
          <Input
            label="URL"
            placeholder="https://app.example.com"
            value={editUrl}
            onChange={(e) => setEditUrl(e.target.value)}
          />
          <Select
            label="Access Status"
            value={editAccessStatus}
            onChange={setEditAccessStatus}
            options={ACCESS_STATUS_EDIT_OPTIONS}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[var(--muted)]">Notes</label>
            <textarea
              className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] resize-none"
              rows={3}
              placeholder="Any notes about how you use this tool..."
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setEditToolId(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} loading={updateTool.isPending}>
              Save
            </Button>
          </div>
        </div>
      </Dialog>

      {/* ─── Delete Confirmation Dialog ───────────────────────────── */}
      <Dialog
        open={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        title="Delete Tool"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">
            Are you sure you want to remove this tool from your stack? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setDeleteConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              loading={deleteTool.isPending}
            >
              Delete
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
