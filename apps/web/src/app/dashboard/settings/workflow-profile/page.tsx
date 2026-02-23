'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, Tabs, Input, Skeleton, SkeletonCard, EmptyState, useToast } from '@/components/ui';
import { ArrowLeft, RotateCcw, Save, Pencil, X, Clock, User } from 'lucide-react';
import Link from 'next/link';

type ProfileSection =
  | 'prospectingMethods'
  | 'outreachStyle'
  | 'inboundHandling'
  | 'pipelineTracking'
  | 'contentHabits'
  | 'meetingScheduling'
  | 'communicationPrefs'
  | 'voiceProfile'
  | 'keyMetrics'
  | 'autonomyLevel';

const SECTION_LABELS: Record<ProfileSection, string> = {
  prospectingMethods: 'Prospecting Methods',
  outreachStyle: 'Outreach Style',
  inboundHandling: 'Inbound Handling',
  pipelineTracking: 'Pipeline Tracking',
  contentHabits: 'Content Habits',
  meetingScheduling: 'Meeting Scheduling',
  communicationPrefs: 'Communication Preferences',
  voiceProfile: 'Voice Profile',
  keyMetrics: 'Key Metrics',
  autonomyLevel: 'Autonomy Level',
};

const SECTIONS = Object.keys(SECTION_LABELS) as ProfileSection[];

function renderValue(value: unknown): string {
  if (value === null || value === undefined) return '--';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map((v) => String(v)).join(', ');
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${renderValue(v)}`)
      .join('; ');
  }
  return String(value);
}

function formatFieldName(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
}

function SectionCard({
  section,
  data,
  onSave,
  saving,
}: {
  section: ProfileSection;
  data: Record<string, unknown> | string | null;
  onSave: (section: ProfileSection, value: Record<string, unknown> | string) => void;
  saving: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [editValues, setEditValues] = useState<Record<string, string>>({});

  const isStringSection = section === 'autonomyLevel';
  const entries = isStringSection
    ? [['level', data as string ?? '']]
    : Object.entries((data as Record<string, unknown>) ?? {});

  const startEdit = () => {
    if (isStringSection) {
      setEditValues({ level: (data as string) ?? '' });
    } else {
      const vals: Record<string, string> = {};
      for (const [key, val] of Object.entries((data as Record<string, unknown>) ?? {})) {
        vals[key] = typeof val === 'string' ? val : JSON.stringify(val);
      }
      setEditValues(vals);
    }
    setEditing(true);
  };

  const handleSave = () => {
    if (isStringSection) {
      onSave(section, editValues.level ?? '');
    } else {
      const parsed: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(editValues)) {
        try {
          parsed[key] = JSON.parse(val);
        } catch {
          parsed[key] = val;
        }
      }
      onSave(section, parsed);
    }
    setEditing(false);
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-sm">{SECTION_LABELS[section]}</h4>
        {!editing ? (
          <button
            onClick={startEdit}
            className="p-2 rounded-lg hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 cursor-pointer"
            title="Edit"
          >
            <Pencil size={14} />
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="p-2 rounded-lg hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 cursor-pointer"
              title="Cancel"
            >
              <X size={14} />
            </button>
            <Button size="sm" onClick={handleSave} loading={saving}>
              <Save size={12} className="mr-1" />
              Save
            </Button>
          </div>
        )}
      </div>

      {!data || (typeof data === 'object' && Object.keys(data as object).length === 0) ? (
        <p className="text-sm text-[var(--muted)] italic">Not configured yet</p>
      ) : editing ? (
        <div className="space-y-3">
          {Object.entries(editValues).map(([key, val]) => (
            <Input
              key={key}
              label={formatFieldName(key)}
              value={val}
              onChange={(e) =>
                setEditValues((prev) => ({ ...prev, [key]: e.target.value }))
              }
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map(([key, val]) => (
            <div key={key as string} className="flex justify-between gap-4 text-sm">
              <span className="text-[var(--muted)] shrink-0">
                {formatFieldName(key as string)}
              </span>
              <span className="text-right truncate">{renderValue(val)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function ChangeHistoryEntry({
  field,
  oldValue,
  newValue,
  changedBy,
  changedAt,
}: {
  field: string;
  oldValue: unknown;
  newValue: unknown;
  changedBy: string;
  changedAt: string | Date;
}) {
  const date = typeof changedAt === 'string' ? new Date(changedAt) : changedAt;

  return (
    <div className="flex items-start gap-3 py-3 border-b border-[var(--card-border)] last:border-0">
      <div className="w-8 h-8 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0 mt-0.5">
        <Clock size={14} className="text-[var(--primary)]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{formatFieldName(field)}</p>
        <div className="flex items-center gap-2 mt-1 text-xs text-[var(--muted)]">
          <span className="line-through truncate max-w-[200px]">
            {renderValue(oldValue) || 'empty'}
          </span>
          <span className="text-[var(--foreground)]">&rarr;</span>
          <span className="truncate max-w-[200px] text-[var(--foreground)]">
            {renderValue(newValue)}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1 text-xs text-[var(--muted)]">
          <User size={10} />
          <span>{changedBy}</span>
          <span>&middot;</span>
          <span>{date.toLocaleDateString()} {date.toLocaleTimeString()}</span>
        </div>
      </div>
    </div>
  );
}

export default function WorkflowProfilePage() {
  const { toast } = useToast();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('profile');

  const profile = trpc.workflowProfile.get.useQuery();
  const history = trpc.workflowProfile.getHistory.useQuery({ limit: 50, offset: 0 });
  const utils = trpc.useUtils();

  const updateProfile = trpc.workflowProfile.update.useMutation({
    onSuccess: () => {
      utils.workflowProfile.get.invalidate();
      utils.workflowProfile.getHistory.invalidate();
      toast('success', 'Profile section updated');
    },
    onError: () => {
      toast('error', 'Failed to update profile');
    },
  });

  const handleSave = (section: ProfileSection, value: Record<string, unknown> | string) => {
    updateProfile.mutate({ [section]: value });
  };

  const isLoading = profile.isLoading;
  const hasProfile = profile.data !== null && profile.data !== undefined;

  return (
    <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/settings"
            className="p-2 rounded-lg hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h2 className="text-2xl font-bold">Workflow Profile</h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              How your GTM agent works for you
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push('/dashboard/onboarding')}
        >
          <RotateCcw size={14} className="mr-2" />
          Re-onboard
        </Button>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <Tabs
          tabs={[
            { id: 'profile', label: 'Profile' },
            { id: 'history', label: 'Change History' },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === 'profile' && (
        <>
          {isLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[...Array(6)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : !hasProfile ? (
            <EmptyState
              icon={<User size={24} />}
              title="No Workflow Profile"
              description="Complete onboarding to build your workflow profile. Your agent will learn your preferences and adapt its behavior."
              action={
                <Button onClick={() => router.push('/dashboard/onboarding')}>
                  Start Onboarding
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {SECTIONS.map((section) => {
                const data = profile.data?.[section] as
                  | Record<string, unknown>
                  | string
                  | null;
                return (
                  <SectionCard
                    key={section}
                    section={section}
                    data={data}
                    onSave={handleSave}
                    saving={updateProfile.isPending}
                  />
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'history' && (
        <>
          {history.isLoading ? (
            <Card>
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : (history.data?.items ?? []).length === 0 ? (
            <EmptyState
              icon={<Clock size={24} />}
              title="No Change History"
              description="Changes to your workflow profile will be tracked here."
            />
          ) : (
            <Card>
              {(history.data?.items ?? []).map((entry, idx) => (
                <ChangeHistoryEntry
                  key={idx}
                  field={entry.field}
                  oldValue={entry.oldValue}
                  newValue={entry.newValue}
                  changedBy={entry.changedBy}
                  changedAt={entry.changedAt}
                />
              ))}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
