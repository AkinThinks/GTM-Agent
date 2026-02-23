'use client';

import { Card, Badge } from '@/components/ui';
import { Zap, UserCheck, Mail, ClipboardList, Wrench, Bell } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface ActivityEvent {
  id: string;
  type: string;
  title: string;
  description: string;
  status: 'running' | 'completed' | 'failed';
  timestamp: string;
  meta?: Record<string, string | number>;
}

const statusColors = {
  running: 'bg-blue-400',
  completed: 'bg-emerald-400',
  failed: 'bg-red-400',
};

const typeIcons: Record<string, LucideIcon> = {
  'agent_run': Zap,
  'contact_enriched': UserCheck,
  'email_sent': Mail,
  'campaign_step': ClipboardList,
  'tool_call': Wrench,
  'webhook': Bell,
};

export function AgentActivityFeed({ events }: { events: ActivityEvent[] }) {
  if (events.length === 0) {
    return (
      <Card>
        <div className="text-center py-8">
          <span className="text-3xl mb-3 block"><Zap size={28} className="text-[var(--muted)]" /></span>
          <p className="text-sm text-[var(--muted)]">No activity yet. Run your agent to see live updates here.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card padding="sm">
      <div className="divide-y divide-[var(--card-border)]">
        {events.map((event) => (
          <div key={event.id} className="flex items-start gap-3 py-3 px-2">
            <div className="relative mt-0.5">
              {(() => { const Icon = typeIcons[event.type] ?? Zap; return <Icon size={16} className="text-[var(--muted)]" />; })()}
              <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ${statusColors[event.status]} border border-[var(--card)]`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium truncate">{event.title}</p>
                {event.status === 'running' && (
                  <div className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                )}
              </div>
              <p className="text-xs text-[var(--muted)] truncate">{event.description}</p>
            </div>
            <span className="text-[10px] text-[var(--muted)] whitespace-nowrap">{event.timestamp}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
