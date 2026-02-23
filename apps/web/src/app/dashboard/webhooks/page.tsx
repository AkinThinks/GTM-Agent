'use client';

import { useState } from 'react';
import { Card, Button, Badge, Input, Dialog, Tabs, EmptyState, Select } from '@/components/ui';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';

const demoEndpoints = [
  { id: 'wh_1', slug: 'hubspot-events', source: 'HubSpot', isActive: true, secret: 'whsec_abc...def', eventFilters: ['contact.creation', 'deal.propertyChange'], eventsReceived: 1247, lastEventAt: '2 min ago', createdAt: 'Jan 15, 2026' },
  { id: 'wh_2', slug: 'stripe-payments', source: 'Stripe', isActive: true, secret: 'whsec_xyz...789', eventFilters: ['invoice.paid', 'customer.subscription.updated'], eventsReceived: 389, lastEventAt: '1 hr ago', createdAt: 'Jan 20, 2026' },
  { id: 'wh_3', slug: 'github-deploys', source: 'Custom', isActive: false, secret: 'whsec_ghi...klm', eventFilters: [], eventsReceived: 56, lastEventAt: '3 days ago', createdAt: 'Feb 1, 2026' },
];

const demoSubscriptions = [
  { id: 'sub_1', targetUrl: 'https://hooks.slack.com/services/T00/B00/xxx', events: ['agent_run.completed', 'contact.enriched'], isActive: true, deliveryRate: 99.8, lastDeliveredAt: '5 min ago' },
  { id: 'sub_2', targetUrl: 'https://api.zapier.com/hooks/catch/123/abc', events: ['campaign.email_sent'], isActive: true, deliveryRate: 100, lastDeliveredAt: '12 min ago' },
];

const recentEvents = [
  { id: 'evt_1', direction: 'inbound' as const, endpoint: 'hubspot-events', eventType: 'contact.creation', status: 'processed' as const, timestamp: '2 min ago' },
  { id: 'evt_2', direction: 'outbound' as const, subscription: 'Slack', eventType: 'agent_run.completed', status: 'delivered' as const, timestamp: '5 min ago' },
  { id: 'evt_3', direction: 'inbound' as const, endpoint: 'stripe-payments', eventType: 'invoice.paid', status: 'processed' as const, timestamp: '1 hr ago' },
  { id: 'evt_4', direction: 'outbound' as const, subscription: 'Zapier', eventType: 'campaign.email_sent', status: 'failed' as const, timestamp: '2 hr ago' },
  { id: 'evt_5', direction: 'inbound' as const, endpoint: 'hubspot-events', eventType: 'deal.propertyChange', status: 'processed' as const, timestamp: '3 hr ago' },
];

const webhookEventTypes = [
  'agent_run.started', 'agent_run.completed', 'agent_run.failed',
  'contact.created', 'contact.enriched', 'contact.scored',
  'campaign.started', 'campaign.email_sent', 'campaign.completed',
  'playbook.triggered', 'playbook.completed',
  'deal.created', 'deal.stage_changed', 'deal.won', 'deal.lost',
  'approval.requested', 'approval.granted', 'approval.denied',
];

export default function WebhooksPage() {
  const [activeTab, setActiveTab] = useState('endpoints');
  const [showCreateEndpoint, setShowCreateEndpoint] = useState(false);
  const [showCreateSubscription, setShowCreateSubscription] = useState(false);
  const [selectedEndpoint, setSelectedEndpoint] = useState<string | null>(null);

  const selected = demoEndpoints.find((e) => e.id === selectedEndpoint);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Webhooks</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Receive events from external tools and send agent events to your stack</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowCreateSubscription(true)}>+ Outbound Subscription</Button>
          <Button onClick={() => setShowCreateEndpoint(true)}>+ Inbound Endpoint</Button>
        </div>
      </div>

      <div className="mb-6">
        <Tabs
          tabs={[
            { id: 'endpoints', label: 'Inbound Endpoints' },
            { id: 'subscriptions', label: 'Outbound Subscriptions' },
            { id: 'events', label: 'Event Log' },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === 'endpoints' && (
        <div className="space-y-4">
          {demoEndpoints.map((ep) => (
            <Card key={ep.id} hover onClick={() => setSelectedEndpoint(ep.id)}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${ep.isActive ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm">{ep.slug}</h4>
                      <Badge variant={ep.isActive ? 'success' : 'default'}>{ep.isActive ? 'Active' : 'Disabled'}</Badge>
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      Source: {ep.source} · {ep.eventFilters.length > 0 ? `Filters: ${ep.eventFilters.join(', ')}` : 'All events'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-xs text-[var(--muted)]">
                  <div className="text-right">
                    <p className="font-medium text-[var(--foreground)]">{ep.eventsReceived.toLocaleString()}</p>
                    <p>events received</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-[var(--foreground)]">{ep.lastEventAt}</p>
                    <p>last event</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[var(--card-border)]">
                <p className="text-xs text-[var(--muted)] font-mono">
                  POST https://api.salesparrot.ai/webhooks/tenant_xxx/{ep.slug}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'subscriptions' && (
        <div className="space-y-4">
          {demoSubscriptions.map((sub) => (
            <Card key={sub.id}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm font-mono text-xs">{sub.targetUrl}</h4>
                    <Badge variant={sub.isActive ? 'success' : 'default'}>{sub.isActive ? 'Active' : 'Paused'}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {sub.events.map((evt) => (
                      <span key={evt} className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] text-[var(--muted)] border border-white/[0.06]">{evt}</span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-6 text-xs text-[var(--muted)]">
                  <div className="text-right">
                    <p className="font-medium text-[var(--foreground)]">{sub.deliveryRate}%</p>
                    <p>delivery rate</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-[var(--foreground)]">{sub.lastDeliveredAt}</p>
                    <p>last delivery</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">Edit</Button>
                    <Button size="sm" variant="ghost">Delete</Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'events' && (
        <Card padding="sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--card-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Direction</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Source / Target</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Event</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--muted)] uppercase">Time</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((evt) => (
                  <tr key={evt.id} className="border-b border-[var(--card-border)] last:border-0 hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <Badge variant={evt.direction === 'inbound' ? 'info' : 'default'}>
                        <span className="inline-flex items-center gap-1">{evt.direction === 'inbound' ? <><ArrowDownLeft size={12} /> In</> : <><ArrowUpRight size={12} /> Out</>}</span>
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {evt.direction === 'inbound' ? evt.endpoint : evt.subscription}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[var(--muted)]">{evt.eventType}</td>
                    <td className="py-3 px-4">
                      <Badge variant={evt.status === 'processed' || evt.status === 'delivered' ? 'success' : 'error'}>
                        {evt.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--muted)]">{evt.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Inbound Endpoint Dialog */}
      <Dialog open={showCreateEndpoint} onClose={() => setShowCreateEndpoint(false)} title="Create Inbound Endpoint">
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">Create a webhook URL to receive events from external tools. We'll auto-generate a signing secret for signature verification.</p>
          <Input label="Endpoint Slug" placeholder="e.g., hubspot-events" />
          <Select
            label="Source Platform"
            value=""
            onChange={() => {}}
            options={[
              { value: '', label: 'Select platform...' },
              { value: 'hubspot', label: 'HubSpot' },
              { value: 'stripe', label: 'Stripe' },
              { value: 'github', label: 'GitHub' },
              { value: 'shopify', label: 'Shopify' },
              { value: 'custom', label: 'Custom / Other' },
            ]}
          />
          <Input label="Event Filters (comma-separated, optional)" placeholder="e.g., contact.creation, deal.propertyChange" />
          <div>
            <label className="text-sm font-medium text-[var(--muted)]">Actions on Event</label>
            <div className="mt-2 space-y-2">
              {['Trigger Agent Run', 'Run Playbook', 'Update Contact', 'Forward to URL'].map((action) => (
                <label key={action} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="rounded border-[var(--card-border)]" />
                  {action}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setShowCreateEndpoint(false)}>Cancel</Button>
            <Button onClick={() => setShowCreateEndpoint(false)}>Create Endpoint</Button>
          </div>
        </div>
      </Dialog>

      {/* Create Outbound Subscription Dialog */}
      <Dialog open={showCreateSubscription} onClose={() => setShowCreateSubscription(false)} title="Create Outbound Subscription">
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">Send agent events to your external tools. We'll sign each payload with HMAC-SHA256 for verification.</p>
          <Input label="Target URL" placeholder="https://hooks.example.com/your-endpoint" />
          <Input label="Signing Secret (optional)" type="password" placeholder="Leave blank to auto-generate" />
          <div>
            <label className="text-sm font-medium text-[var(--muted)]">Subscribe to Events</label>
            <div className="mt-2 grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
              {webhookEventTypes.map((evt) => (
                <label key={evt} className="flex items-center gap-2 text-xs py-1">
                  <input type="checkbox" className="rounded border-[var(--card-border)]" />
                  <span className="font-mono text-[var(--muted)]">{evt}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setShowCreateSubscription(false)}>Cancel</Button>
            <Button onClick={() => setShowCreateSubscription(false)}>Create Subscription</Button>
          </div>
        </div>
      </Dialog>

      {/* Endpoint Detail Dialog */}
      <Dialog open={!!selectedEndpoint} onClose={() => setSelectedEndpoint(null)} title={`Endpoint: ${selected?.slug ?? ''}`}>
        {selected && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
              <p className="text-xs text-[var(--muted)] mb-1">Webhook URL</p>
              <p className="text-sm font-mono break-all">https://api.salesparrot.ai/webhooks/tenant_xxx/{selected.slug}</p>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
              <p className="text-xs text-[var(--muted)] mb-1">Signing Secret</p>
              <p className="text-sm font-mono">{selected.secret}</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selected.eventsReceived.toLocaleString()}</p>
                <p className="text-[10px] text-[var(--muted)]">Total Events</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selected.lastEventAt}</p>
                <p className="text-[10px] text-[var(--muted)]">Last Event</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-white/[0.02] border border-[var(--card-border)]">
                <p className="text-lg font-bold">{selected.createdAt}</p>
                <p className="text-[10px] text-[var(--muted)]">Created</p>
              </div>
            </div>
            {selected.eventFilters.length > 0 && (
              <div>
                <p className="text-xs text-[var(--muted)] mb-2">Event Filters</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.eventFilters.map((f) => (
                    <span key={f} className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-mono text-[var(--muted)] border border-white/[0.06]">{f}</span>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-3 mt-4">
              <Button size="sm" variant="danger">Delete</Button>
              <Button size="sm" variant="outline" onClick={() => setSelectedEndpoint(null)}>Close</Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
