'use client';

import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { Check, ChevronRight } from 'lucide-react';

interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  completed: boolean;
  href?: string;
}

const defaultChecklist: ChecklistItem[] = [
  { id: 'profile', label: 'Set up business profile', description: 'Tell your agent about your market', completed: true, href: '/dashboard/settings' },
  { id: 'crm', label: 'Connect your CRM', description: 'Sync contacts and deals automatically', completed: false, href: '/dashboard/integrations' },
  { id: 'first_run', label: 'Run your first agent task', description: 'Find prospects matching your ICP', completed: true },
  { id: 'team', label: 'Invite your team', description: 'Add colleagues with role-based access', completed: false, href: '/dashboard/team' },
  { id: 'webhook', label: 'Set up a webhook', description: 'Send agent events to your tools', completed: false, href: '/dashboard/webhooks' },
  { id: 'campaign', label: 'Create your first campaign', description: 'Automate outreach at scale', completed: false, href: '/dashboard/campaigns' },
];

export function OnboardingChecklist() {
  const [items] = useState(defaultChecklist);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const completed = items.filter((i) => i.completed).length;
  const total = items.length;
  const pct = Math.round((completed / total) * 100);

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">Getting Started</h3>
          <p className="text-xs text-[var(--muted)]">{completed} of {total} completed</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-[#FF6B35]">{pct}%</span>
          <button onClick={() => setDismissed(true)} className="text-[var(--muted)] hover:text-[var(--foreground)] text-xs py-2 cursor-pointer transition-colors duration-200">
            Dismiss
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full bg-white/[0.05] mb-4 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#FF6B35] to-[#14B8A6] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="space-y-1">
        {items.map((item) => (
          <a
            key={item.id}
            href={item.href ?? '#'}
            className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-white/[0.02] transition-colors group"
          >
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
              item.completed
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-white/[0.05] text-[var(--muted)] group-hover:border-[var(--primary)] border border-white/[0.1]'
            }`}>
              {item.completed ? <Check size={12} /> : ''}
            </div>
            <div className="flex-1">
              <p className={`text-sm ${item.completed ? 'text-[var(--muted)] line-through' : ''}`}>{item.label}</p>
              <p className="text-[10px] text-[var(--muted)]">{item.description}</p>
            </div>
            {!item.completed && (
              <span className="text-[10px] text-[var(--primary)] opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">Start <ChevronRight size={12} /></span>
            )}
          </a>
        ))}
      </div>
    </Card>
  );
}
