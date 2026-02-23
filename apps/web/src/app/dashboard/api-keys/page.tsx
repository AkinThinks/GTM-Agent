'use client';

import { useState } from 'react';
import { Card, Button, Badge, Input, Dialog, Select } from '@/components/ui';
import { Key } from 'lucide-react';

const scopeGroups = [
  {
    label: 'Agent',
    scopes: [
      { id: 'agent:run', description: 'Trigger agent runs' },
      { id: 'agent:read', description: 'View run history and status' },
    ],
  },
  {
    label: 'Contacts',
    scopes: [
      { id: 'contacts:read', description: 'Read contact data' },
      { id: 'contacts:write', description: 'Create and update contacts' },
    ],
  },
  {
    label: 'Campaigns',
    scopes: [
      { id: 'campaigns:read', description: 'View campaigns' },
      { id: 'campaigns:write', description: 'Create and manage campaigns' },
    ],
  },
  {
    label: 'Webhooks',
    scopes: [
      { id: 'webhooks:read', description: 'View webhook endpoints' },
      { id: 'webhooks:write', description: 'Manage webhook endpoints' },
    ],
  },
  {
    label: 'Connectors',
    scopes: [
      { id: 'connectors:read', description: 'View connected integrations' },
      { id: 'connectors:write', description: 'Manage integrations' },
    ],
  },
  {
    label: 'Analytics',
    scopes: [
      { id: 'analytics:read', description: 'Read analytics data' },
    ],
  },
  {
    label: 'Browser',
    scopes: [
      { id: 'browser:use', description: 'Run browser automation tasks' },
    ],
  },
];

const demoKeys = [
  {
    id: 'key_1', name: 'Production API', prefix: 'sp_live_a1b2...c3d4',
    scopes: ['agent:run', 'agent:read', 'contacts:read', 'contacts:write', 'campaigns:read'],
    lastUsed: '2 min ago', createdAt: 'Jan 10, 2026', requestsToday: 347, rateLimit: 1000,
  },
  {
    id: 'key_2', name: 'Zapier Integration', prefix: 'sp_live_e5f6...g7h8',
    scopes: ['agent:run', 'contacts:read', 'webhooks:read'],
    lastUsed: '1 hr ago', createdAt: 'Feb 1, 2026', requestsToday: 56, rateLimit: 500,
  },
  {
    id: 'key_3', name: 'Analytics Dashboard', prefix: 'sp_live_i9j0...k1l2',
    scopes: ['analytics:read', 'contacts:read', 'campaigns:read'],
    lastUsed: '3 hr ago', createdAt: 'Feb 10, 2026', requestsToday: 12, rateLimit: 200,
  },
];

export default function ApiKeysPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [showNewKey, setShowNewKey] = useState(false);
  const [showDetail, setShowDetail] = useState<string | null>(null);
  const [selectedScopes, setSelectedScopes] = useState<Set<string>>(new Set());

  const selectedKey = demoKeys.find((k) => k.id === showDetail);

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) => {
      const next = new Set(prev);
      if (next.has(scope)) next.delete(scope);
      else next.add(scope);
      return next;
    });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>API Keys</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Programmatic access to Sales Parrot — trigger runs, sync contacts, read analytics</p>
        </div>
        <Button onClick={() => { setSelectedScopes(new Set()); setShowCreate(true); }}>+ Create API Key</Button>
      </div>

      <div className="space-y-4">
        {demoKeys.map((key) => (
          <Card key={key.id} hover onClick={() => setShowDetail(key.id)}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF6B35]/10 to-[#FF6B35]/5 border border-[#FF6B35]/15 flex items-center justify-center">
                  <Key size={18} />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">{key.name}</h4>
                  <p className="text-xs font-mono text-[var(--muted)]">{key.prefix}</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex flex-wrap gap-1.5">
                  {key.scopes.slice(0, 3).map((scope) => (
                    <span key={scope} className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-mono text-[var(--muted)] border border-white/[0.06]">{scope}</span>
                  ))}
                  {key.scopes.length > 3 && (
                    <span className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] text-[var(--muted)] border border-white/[0.06]">+{key.scopes.length - 3} more</span>
                  )}
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-medium">{key.requestsToday} / {key.rateLimit}</p>
                  <p className="text-[10px] text-[var(--muted)]">requests today</p>
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-medium">{key.lastUsed}</p>
                  <p className="text-[10px] text-[var(--muted)]">last used</p>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-8" padding="lg">
        <h3 className="text-sm font-semibold mb-3">Quick Start</h3>
        <p className="text-xs text-[var(--muted)] mb-4">Use your API key to trigger agent runs or manage contacts programmatically.</p>
        <div className="rounded-lg border border-[var(--card-border)] overflow-hidden">
          <div className="bg-white/[0.02] px-3 py-1.5 border-b border-[var(--card-border)]">
            <span className="text-[10px] text-[var(--muted)] font-mono">cURL</span>
          </div>
          <pre className="p-3 text-xs font-mono text-[var(--muted)] leading-relaxed overflow-x-auto whitespace-pre">{`curl -X POST https://api.salesparrot.ai/v1/agent/run \\
  -H "Authorization: Bearer sp_live_your_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "goal": "Find 10 SaaS companies in NYC with 50-200 employees",
    "playbook_id": "pb_lead_qualification"
  }'`}</pre>
        </div>
      </Card>

      {/* Create API Key Dialog */}
      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="Create API Key">
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">Create a scoped API key for programmatic access. You'll only see the full key once.</p>
          <Input label="Key Name" placeholder="e.g., Production API" />
          <Select
            label="Rate Limit"
            value="1000"
            onChange={() => {}}
            options={[
              { value: '200', label: '200 req/day' },
              { value: '500', label: '500 req/day' },
              { value: '1000', label: '1,000 req/day' },
              { value: '5000', label: '5,000 req/day' },
            ]}
          />
          <div>
            <label className="text-sm font-medium text-[var(--muted)]">Scopes</label>
            <p className="text-[10px] text-[var(--muted)] mb-2">Select which permissions this key should have.</p>
            <div className="space-y-4 max-h-56 overflow-y-auto">
              {scopeGroups.map((group) => (
                <div key={group.label}>
                  <p className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider mb-1.5">{group.label}</p>
                  <div className="space-y-1">
                    {group.scopes.map((scope) => (
                      <label key={scope.id} className="flex items-center gap-2 py-1 px-2 rounded hover:bg-white/[0.02] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedScopes.has(scope.id)}
                          onChange={() => toggleScope(scope.id)}
                          className="rounded border-[var(--card-border)]"
                        />
                        <span className="text-xs font-mono">{scope.id}</span>
                        <span className="text-[10px] text-[var(--muted)] ml-auto">{scope.description}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={() => { setShowCreate(false); setShowNewKey(true); }}>Create Key</Button>
          </div>
        </div>
      </Dialog>

      {/* Show New Key Dialog */}
      <Dialog open={showNewKey} onClose={() => setShowNewKey(false)} title="API Key Created">
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/20">
            <p className="text-sm font-medium text-amber-400 mb-2">Copy your API key now — you won't be able to see it again.</p>
            <div className="p-3 rounded bg-black/30 border border-[var(--card-border)]">
              <p className="text-sm font-mono break-all select-all">sp_live_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6</p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setShowNewKey(false)}>Done</Button>
          </div>
        </div>
      </Dialog>

      {/* Key Detail Dialog */}
      <Dialog open={!!showDetail} onClose={() => setShowDetail(null)} title={selectedKey?.name ?? ''}>
        {selectedKey && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
              <p className="text-xs text-[var(--muted)] mb-1">Key Prefix</p>
              <p className="text-sm font-mono">{selectedKey.prefix}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedKey.requestsToday}</p>
                <p className="text-[10px] text-[var(--muted)]">Today</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedKey.rateLimit}</p>
                <p className="text-[10px] text-[var(--muted)]">Daily Limit</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedKey.lastUsed}</p>
                <p className="text-[10px] text-[var(--muted)]">Last Used</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selectedKey.createdAt}</p>
                <p className="text-[10px] text-[var(--muted)]">Created</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-[var(--muted)] mb-2">Scopes</p>
              <div className="flex flex-wrap gap-1.5">
                {selectedKey.scopes.map((scope) => (
                  <span key={scope} className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-mono text-[var(--muted)] border border-white/[0.06]">{scope}</span>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <Button size="sm" variant="danger">Revoke Key</Button>
              <Button size="sm" variant="outline" onClick={() => setShowDetail(null)}>Close</Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
