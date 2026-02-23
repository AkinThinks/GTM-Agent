'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, Button, Input, Select, Badge, useToast } from '@/components/ui';
import { MessageSquare, Briefcase, Smartphone, Send, Gamepad2, UserCog, CalendarClock, ChevronRight } from 'lucide-react';

export default function SettingsPage() {
  const { toast } = useToast();
  const [approvalMode, setApprovalMode] = useState('high-risk-only');
  const [maxRuns, setMaxRuns] = useState('5000');
  const [notifyEmail, setNotifyEmail] = useState('');
  const [timezone, setTimezone] = useState('America/New_York');

  const handleSave = () => {
    toast('success', 'Settings saved successfully');
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Settings</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Configure your SalesParrot agent and workspace</p>
        </div>
        <Button onClick={handleSave}>Save Changes</Button>
      </div>

      <div className="space-y-6 max-w-2xl">
        {/* OpenClaw Gateway */}
        <Card>
          <h3 className="text-lg font-semibold mb-4">OpenClaw Gateway</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-[var(--muted)]">Gateway URL</span>
              <code className="font-mono text-xs bg-[var(--background)] px-2 py-1 rounded">http://127.0.0.1:18789</code>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[var(--muted)]">WebChat</span>
              <a href="http://127.0.0.1:18789" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] hover:underline text-xs">Open WebChat</a>
            </div>
          </div>
        </Card>

        {/* Agent Configuration */}
        <Card>
          <h3 className="text-lg font-semibold mb-4">Agent Configuration</h3>
          <div className="space-y-4">
            <Select
              label="Approval Policy"
              value={approvalMode}
              onChange={setApprovalMode}
              options={[
                { value: 'always', label: 'Require approval for all actions' },
                { value: 'high-risk-only', label: 'Require approval for high-risk actions only' },
                { value: 'never', label: 'Auto-approve all actions' },
              ]}
            />
            <Input label="Max Runs Per Month" type="number" value={maxRuns} onChange={(e) => setMaxRuns(e.target.value)} />
            <Input label="Notification Email" type="email" placeholder="alerts@company.com" value={notifyEmail} onChange={(e) => setNotifyEmail(e.target.value)} />
            <Select
              label="Timezone"
              value={timezone}
              onChange={setTimezone}
              options={[
                { value: 'America/New_York', label: 'Eastern Time (ET)' },
                { value: 'America/Chicago', label: 'Central Time (CT)' },
                { value: 'America/Denver', label: 'Mountain Time (MT)' },
                { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
                { value: 'Europe/London', label: 'GMT' },
                { value: 'Europe/Berlin', label: 'CET' },
              ]}
            />
          </div>
        </Card>

        {/* AI Models */}
        <Card>
          <h3 className="text-lg font-semibold mb-4">AI Models</h3>
          <div className="space-y-3 text-sm">
            {[
              { label: 'Planner', model: 'claude-sonnet-4-5' },
              { label: 'Reviewer', model: 'claude-sonnet-4-5' },
              { label: 'Complex Tasks', model: 'claude-opus-4-6' },
            ].map((m) => (
              <div key={m.label} className="flex justify-between items-center">
                <span className="text-[var(--muted)]">{m.label}</span>
                <code className="font-mono text-xs bg-[var(--background)] px-2 py-1 rounded">{m.model}</code>
              </div>
            ))}
          </div>
        </Card>

        {/* Channels */}
        <Card>
          <h3 className="text-lg font-semibold mb-4">Channels</h3>
          <div className="space-y-3">
            {([
              { name: 'WhatsApp', status: 'recommended', icon: <Smartphone size={18} className="text-emerald-400" /> },
              { name: 'Telegram', status: 'recommended', icon: <Send size={18} className="text-emerald-400" /> },
              { name: 'Slack', status: 'not configured', icon: <Briefcase size={18} /> },
              { name: 'Discord', status: 'not configured', icon: <Gamepad2 size={18} /> },
              { name: 'WebChat', status: 'active', icon: <MessageSquare size={18} /> },
            ] as const).map((channel) => (
              <div key={channel.name} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <span>{channel.icon}</span>
                  <span className="text-sm">{channel.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={channel.status === 'active' ? 'success' : channel.status === 'recommended' ? 'warning' : 'default'}>{channel.status}</Badge>
                  {channel.status !== 'active' && (
                    <Button size="sm" variant={channel.status === 'recommended' ? 'primary' : 'outline'}>
                      {channel.status === 'recommended' ? 'Connect' : 'Configure'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Workflow Profile */}
        <Link href="/dashboard/settings/workflow-profile" className="block">
          <Card hover>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                  <UserCog size={18} className="text-[var(--primary)]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Workflow Profile</h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Configure how your agent approaches sales and marketing</p>
                </div>
              </div>
              <ChevronRight size={18} className="text-[var(--muted)]" />
            </div>
          </Card>
        </Link>

        {/* Briefing Schedule */}
        <Link href="/dashboard/settings/briefings" className="block">
          <Card hover>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                  <CalendarClock size={18} className="text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Briefing Schedule</h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">Set up morning, evening, and weekly briefings</p>
                </div>
              </div>
              <ChevronRight size={18} className="text-[var(--muted)]" />
            </div>
          </Card>
        </Link>

        {/* Danger Zone */}
        <Card className="border-red-500/20">
          <h3 className="text-lg font-semibold text-red-400 mb-4">Danger Zone</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Delete All Agent Data</p>
              <p className="text-xs text-[var(--muted)]">Permanently delete all runs, steps, and conversation history</p>
            </div>
            <Button size="sm" variant="danger">Delete Data</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
