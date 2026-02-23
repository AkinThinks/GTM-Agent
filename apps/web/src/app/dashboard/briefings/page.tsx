'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, Skeleton, EmptyState, Tabs } from '@/components/ui';
import {
  Sun,
  Moon,
  CalendarDays,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  TrendingUp,
  Star,
  BookOpen,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────

type BriefingType = 'morning' | 'evening' | 'weekly' | 'alert';

interface BriefingContent {
  narrative?: string;
  metrics?: Record<string, string | number>;
  highlights?: string[];
}

// ─── Helpers ──────────────────────────────────────────────────────

function timeAgo(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ─── Constants ────────────────────────────────────────────────────

const TYPE_ICONS: Record<BriefingType, React.ReactNode> = {
  morning: <Sun size={16} />,
  evening: <Moon size={16} />,
  weekly: <CalendarDays size={16} />,
  alert: <AlertTriangle size={16} />,
};

const TYPE_COLORS: Record<BriefingType, string> = {
  morning: 'bg-amber-500/10 text-amber-400',
  evening: 'bg-indigo-500/10 text-indigo-400',
  weekly: 'bg-teal-500/10 text-teal-400',
  alert: 'bg-red-500/10 text-red-400',
};

const TYPE_BADGE_VARIANT: Record<BriefingType, 'warning' | 'info' | 'success' | 'error'> = {
  morning: 'warning',
  evening: 'info',
  weekly: 'success',
  alert: 'error',
};

const TYPE_LABELS: Record<BriefingType, string> = {
  morning: 'Morning',
  evening: 'Evening',
  weekly: 'Weekly',
  alert: 'Alert',
};

// ─── Component ────────────────────────────────────────────────────

export default function BriefingsPage() {
  const [typeFilter, setTypeFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showGenerateMenu, setShowGenerateMenu] = useState(false);

  const briefings = trpc.briefings.getHistory.useQuery({
    limit: 50,
    offset: 0,
    type: typeFilter !== 'all' ? (typeFilter as BriefingType) : undefined,
  });

  const utils = trpc.useUtils();

  const generateBriefing = trpc.briefings.generateByType.useMutation({
    onSuccess: () => {
      utils.briefings.getHistory.invalidate();
      setShowGenerateMenu(false);
    },
  });

  const items = briefings.data ?? [];

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const parseContent = (content: unknown): BriefingContent => {
    if (!content) return {};
    if (typeof content === 'object') return content as BriefingContent;
    if (typeof content === 'string') {
      try {
        return JSON.parse(content) as BriefingContent;
      } catch {
        return { narrative: content };
      }
    }
    return {};
  };

  return (
    <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold">Briefings</h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            Daily and weekly summaries of your GTM activity
          </p>
        </div>
        <div className="relative">
          <Button onClick={() => setShowGenerateMenu(!showGenerateMenu)}>
            <Sparkles size={16} className="mr-1.5" />
            Generate Now
            <ChevronDown size={14} className="ml-1.5" />
          </Button>

          {/* Generate dropdown */}
          {showGenerateMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowGenerateMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-[var(--card-border)] bg-[var(--card)] shadow-2xl z-50 overflow-hidden">
                {(['morning', 'evening', 'weekly'] as BriefingType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => generateBriefing.mutate({ type })}
                    disabled={generateBriefing.isPending}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-left hover:bg-white/5 transition-colors duration-200 cursor-pointer disabled:opacity-50"
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${TYPE_COLORS[type]}`}>
                      {TYPE_ICONS[type]}
                    </span>
                    <span>{TYPE_LABELS[type]} Briefing</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="mb-6">
        <Tabs
          tabs={[
            { id: 'all', label: 'All' },
            { id: 'morning', label: 'Morning' },
            { id: 'evening', label: 'Evening' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'alert', label: 'Alert' },
          ]}
          activeTab={typeFilter}
          onChange={setTypeFilter}
        />
      </div>

      {/* Generating indicator */}
      {generateBriefing.isPending && (
        <div className="flex items-center gap-3 mb-6 p-4 rounded-lg bg-[var(--primary)]/5 border border-[var(--primary)]/20">
          <div className="animate-spin">
            <Sparkles size={16} className="text-[var(--primary)]" />
          </div>
          <span className="text-sm text-[var(--primary)]">
            Generating briefing...
          </span>
        </div>
      )}

      {/* Briefing cards */}
      {briefings.isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <div className="flex items-start gap-4">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-5 w-20 mb-3 rounded-full" />
                  <Skeleton className="h-4 w-full mb-1" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={28} />}
          title="No briefings yet"
          description={
            typeFilter !== 'all'
              ? `No ${TYPE_LABELS[typeFilter as BriefingType]?.toLowerCase() ?? typeFilter} briefings found. Try selecting a different type or generate one now.`
              : 'Your daily and weekly briefings will appear here. Generate your first briefing to get started.'
          }
          action={
            <Button onClick={() => generateBriefing.mutate({ type: 'morning' })} loading={generateBriefing.isPending}>
              <Sparkles size={16} className="mr-1.5" />
              Generate Morning Briefing
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((briefing) => {
            const bType = (briefing.type ?? 'morning') as BriefingType;
            const content = parseContent(briefing.content);
            const narrative = content.narrative ?? '';
            const isExpanded = expandedId === briefing.id;
            const needsTruncation = narrative.length > 200;
            const displayNarrative = isExpanded || !needsTruncation
              ? narrative
              : narrative.slice(0, 200) + '...';

            return (
              <Card
                key={briefing.id}
                hover={needsTruncation}
                onClick={needsTruncation ? () => toggleExpand(briefing.id) : undefined}
              >
                <div className="flex items-start gap-4">
                  {/* Type icon */}
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${TYPE_COLORS[bType]}`}
                  >
                    {TYPE_ICONS[bType] ?? <BookOpen size={16} />}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {/* Date + type + generated time */}
                    <div className="flex items-center gap-3 flex-wrap mb-2">
                      <span className="text-sm font-semibold text-[var(--foreground)]">
                        {formatDate(briefing.date)}
                      </span>
                      <Badge variant={TYPE_BADGE_VARIANT[bType]}>
                        {TYPE_LABELS[bType]}
                      </Badge>
                      {briefing.generatedAt && (
                        <span className="text-[10px] text-[var(--muted)]">
                          Generated {timeAgo(briefing.generatedAt)}
                        </span>
                      )}
                    </div>

                    {/* Narrative */}
                    {narrative && (
                      <p className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-wrap">
                        {displayNarrative}
                      </p>
                    )}

                    {/* Expand/collapse toggle */}
                    {needsTruncation && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(briefing.id);
                        }}
                        className="flex items-center gap-1 text-xs text-[var(--primary)] mt-2 cursor-pointer hover:underline"
                      >
                        {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        {isExpanded ? 'Show less' : 'Read more'}
                      </button>
                    )}

                    {/* Expanded: Metrics */}
                    {isExpanded && content.metrics && Object.keys(content.metrics).length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[var(--card-border)]">
                        <div className="flex items-center gap-1.5 mb-3">
                          <TrendingUp size={14} className="text-[var(--primary)]" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Metrics
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                          {Object.entries(content.metrics).map(([key, value]) => (
                            <div
                              key={key}
                              className="p-3 rounded-lg bg-white/[0.03] border border-[var(--card-border)]"
                            >
                              <p className="text-[10px] text-[var(--muted)] uppercase tracking-wider mb-1">
                                {key.replace(/_/g, ' ')}
                              </p>
                              <p className="text-sm font-semibold">{String(value)}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Expanded: Highlights */}
                    {isExpanded && content.highlights && content.highlights.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[var(--card-border)]">
                        <div className="flex items-center gap-1.5 mb-3">
                          <Star size={14} className="text-[var(--primary)]" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Highlights
                          </span>
                        </div>
                        <ul className="space-y-2">
                          {content.highlights.map((highlight, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-sm text-[var(--muted)]"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] mt-1.5 shrink-0" />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
