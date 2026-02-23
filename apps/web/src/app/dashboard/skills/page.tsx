'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import {
  Card,
  Button,
  Badge,
  Tabs,
  EmptyState,
  SkeletonCard,
  Dialog,
  Input,
  Select,
  useToast,
} from '@/components/ui';
import { SkillCard } from '@/components/skills/skill-card';
import { PublishDialog } from '@/components/skills/publish-dialog';
import {
  Store,
  Search,
  Plus,
  Package,
  CheckCircle2,
  Star,
  Download,
} from 'lucide-react';

const CATEGORIES = [
  { id: '', label: 'All' },
  { id: 'outbound', label: 'Outbound' },
  { id: 'inbound', label: 'Inbound' },
  { id: 'content', label: 'Content' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'operations', label: 'Operations' },
];

const CREATOR_OPTIONS = [
  { value: '', label: 'All Creators' },
  { value: 'official', label: 'Official' },
  { value: 'community', label: 'Community' },
  { value: 'custom', label: 'Custom' },
];

const CATEGORY_SELECT_OPTIONS = [
  { value: 'outbound', label: 'Outbound' },
  { value: 'inbound', label: 'Inbound' },
  { value: 'content', label: 'Content' },
  { value: 'intelligence', label: 'Intelligence' },
  { value: 'operations', label: 'Operations' },
];

const TABS = [
  { id: 'all', label: 'All Skills' },
  { id: 'mine', label: 'My Skills' },
];

export default function SkillStorePage() {
  const [activeTab, setActiveTab] = useState('all');
  const [category, setCategory] = useState('');
  const [creator, setCreator] = useState('');
  const [search, setSearch] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [publishSkillId, setPublishSkillId] = useState<string | null>(null);

  // Create custom skill form state
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState('outbound');
  const [newToolName, setNewToolName] = useState('');
  const [newTags, setNewTags] = useState('');

  const { toast } = useToast();
  const utils = trpc.useUtils();

  // ── All Skills query ──
  const allSkills = trpc.skillStore.listSkills.useQuery(
    {
      limit: 30,
      offset: 0,
      category: category || undefined,
      creator: creator || undefined,
      search: search || undefined,
    },
    { enabled: activeTab === 'all' },
  );

  // ── My Skills query ──
  const mySkills = trpc.skillStore.getMySkills.useQuery(undefined, {
    enabled: activeTab === 'mine',
  });

  // ── Create custom skill mutation ──
  const createMutation = trpc.skillStore.createCustomSkill.useMutation({
    onSuccess: () => {
      toast('success', 'Custom skill created successfully');
      utils.skillStore.getMySkills.invalidate();
      utils.skillStore.listSkills.invalidate();
      setShowCreateDialog(false);
      resetCreateForm();
    },
    onError: (err) => {
      toast('error', err.message || 'Failed to create skill');
    },
  });

  // ── Uninstall mutation ──
  const uninstallMutation = trpc.skillStore.uninstall.useMutation({
    onSuccess: () => {
      toast('success', 'Skill uninstalled');
      utils.skillStore.getMySkills.invalidate();
      utils.skillStore.listSkills.invalidate();
    },
    onError: (err) => {
      toast('error', err.message || 'Failed to uninstall');
    },
  });

  function resetCreateForm() {
    setNewName('');
    setNewDescription('');
    setNewCategory('outbound');
    setNewToolName('');
    setNewTags('');
  }

  function handleCreateSubmit() {
    if (!newName.trim() || !newDescription.trim()) return;
    const tags = newTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    createMutation.mutate({
      name: newName.trim(),
      description: newDescription.trim(),
      category: newCategory,
      openclawToolName: newToolName.trim() || undefined,
      tags: tags.length > 0 ? tags : undefined,
    });
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h2
            className="text-2xl font-bold"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Skill Store
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Reusable GTM workflows powered by OpenClaw
          </p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="mb-6">
        <Tabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      {/* ── All Skills Tab ── */}
      {activeTab === 'all' && (
        <>
          {/* Filters row */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            {/* Category pills */}
            <div className="flex gap-1.5 flex-wrap flex-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 cursor-pointer ${
                    category === cat.id
                      ? 'bg-[var(--primary)] text-white'
                      : 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Creator filter + Search */}
            <div className="flex gap-3 items-start">
              <div className="w-36">
                <Select
                  value={creator}
                  onChange={setCreator}
                  options={CREATOR_OPTIONS}
                />
              </div>
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />
                <input
                  type="text"
                  placeholder="Search skills..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-48 pl-8 pr-3 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm transition-colors duration-200 focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
            </div>
          </div>

          {/* Skills grid */}
          {allSkills.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : !allSkills.data?.skills.length ? (
            <EmptyState
              icon={<Store size={28} />}
              title="No skills found"
              description="Try adjusting your filters or search terms to find skills."
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allSkills.data.skills.map((skill) => (
                  <SkillCard key={skill.id} skill={skill} />
                ))}
              </div>
              <p className="text-xs text-[var(--muted)] text-center pt-4">
                Showing {allSkills.data.skills.length} of {allSkills.data.total} skills
              </p>
            </>
          )}
        </>
      )}

      {/* ── My Skills Tab ── */}
      {activeTab === 'mine' && (
        <>
          {mySkills.isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : (
            <>
              {/* Installed Skills Section */}
              <div className="mb-8">
                <h3
                  className="text-lg font-semibold mb-4"
                  style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
                >
                  Installed Skills
                </h3>

                {!mySkills.data?.installed.length ? (
                  <EmptyState
                    icon={<Package size={28} />}
                    title="No installed skills"
                    description="Browse the skill store and install skills to enhance your GTM workflows."
                    action={
                      <Button onClick={() => setActiveTab('all')}>
                        Browse Skills
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {mySkills.data.installed.map(({ installation, skill }) => (
                      <Card key={installation.id} padding="sm">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-[var(--primary)]">
                              {skill.name.charAt(0).toUpperCase()}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold truncate">
                                {skill.name}
                              </span>
                              <Badge variant="success">
                                <CheckCircle2 size={10} className="mr-1" />
                                Active
                              </Badge>
                              <span className="text-[10px] text-[var(--muted)] capitalize">
                                {skill.category}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--muted)] truncate mt-0.5">
                              {skill.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-[var(--muted)] shrink-0">
                            <span className="flex items-center gap-1">
                              <Download size={12} />
                              {skill.installCount}
                            </span>
                            {skill.averageRating && (
                              <span className="flex items-center gap-1">
                                <Star size={12} className="text-amber-400 fill-amber-400" />
                                {parseFloat(skill.averageRating).toFixed(1)}
                              </span>
                            )}
                          </div>

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              uninstallMutation.mutate({ skillId: skill.id })
                            }
                            loading={uninstallMutation.isPending}
                          >
                            Uninstall
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Custom Skills Section */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3
                    className="text-lg font-semibold"
                    style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
                  >
                    Custom Skills
                  </h3>
                  <Button size="sm" onClick={() => setShowCreateDialog(true)}>
                    <Plus size={14} className="mr-1" />
                    Create Custom Skill
                  </Button>
                </div>

                {!mySkills.data?.custom.length ? (
                  <EmptyState
                    icon={<Plus size={28} />}
                    title="No custom skills yet"
                    description="Build your own GTM skill and optionally publish it to the community."
                    action={
                      <Button onClick={() => setShowCreateDialog(true)}>
                        Create Custom Skill
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {mySkills.data.custom.map((skill) => (
                      <Card key={skill.id} padding="sm">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
                            <span className="text-sm font-bold text-purple-400">
                              {skill.name.charAt(0).toUpperCase()}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold truncate">
                                {skill.name}
                              </span>
                              <Badge variant="default">Custom</Badge>
                              {skill.isPublished ? (
                                <Badge variant="success">Published</Badge>
                              ) : (
                                <Badge variant="warning">Draft</Badge>
                              )}
                            </div>
                            <p className="text-xs text-[var(--muted)] truncate mt-0.5">
                              {skill.description}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!skill.isPublished && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setPublishSkillId(skill.id)}
                              >
                                Publish
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Create Custom Skill Dialog */}
      <Dialog
        open={showCreateDialog}
        onClose={() => {
          setShowCreateDialog(false);
          resetCreateForm();
        }}
        title="Create Custom Skill"
      >
        <div className="space-y-4">
          <Input
            label="Name"
            placeholder="e.g. LinkedIn Auto-Responder"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[var(--muted)]">
              Description
            </label>
            <textarea
              placeholder="Describe what this skill does..."
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] min-h-[80px] resize-none"
            />
          </div>

          <Select
            label="Category"
            value={newCategory}
            onChange={setNewCategory}
            options={CATEGORY_SELECT_OPTIONS}
          />

          <Input
            label="OpenClaw Tool Name"
            placeholder="e.g. linkedin_auto_respond"
            value={newToolName}
            onChange={(e) => setNewToolName(e.target.value)}
          />

          <Input
            label="Tags (comma-separated)"
            placeholder="e.g. linkedin, automation, outbound"
            value={newTags}
            onChange={(e) => setNewTags(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => {
                setShowCreateDialog(false);
                resetCreateForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateSubmit}
              loading={createMutation.isPending}
              disabled={!newName.trim() || !newDescription.trim()}
            >
              Create Skill
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Publish Dialog */}
      {publishSkillId && (
        <PublishDialog
          skillId={publishSkillId}
          open={!!publishSkillId}
          onClose={() => setPublishSkillId(null)}
          onPublished={() => {
            utils.skillStore.getMySkills.invalidate();
            utils.skillStore.listSkills.invalidate();
          }}
        />
      )}
    </div>
  );
}
