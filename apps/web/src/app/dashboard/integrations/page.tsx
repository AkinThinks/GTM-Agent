'use client';

import { useState } from 'react';
import { Card, Button, Badge, Input, Dialog } from '@/components/ui';
import { Globe, Cloud, Rocket, Mail, Search, BarChart3, Share2, MessageSquare, Calendar, Target, CreditCard, Database, Zap, Wrench, Megaphone, Users, FileText, Brain, Smartphone, Send, Gamepad2, Timer, Link2, Box, Radio, Layers, Shield, Briefcase } from 'lucide-react';

const connectorIcons: Record<string, { icon: React.ReactNode; color: string }> = {
  hubspot: { icon: <Globe size={18} />, color: '#FF7A59' },
  salesforce: { icon: <Cloud size={18} />, color: '#00A1E0' },
  pipedrive: { icon: <Target size={18} />, color: '#25B856' },
  close: { icon: <Briefcase size={18} />, color: '#2B6BFF' },
  copper: { icon: <Database size={18} />, color: '#FF6B35' },
  apollo: { icon: <Rocket size={18} />, color: '#6C5CE7' },
  clearbit: { icon: <Search size={18} />, color: '#3B7DDD' },
  zoominfo: { icon: <Users size={18} />, color: '#6D2AE0' },
  lusha: { icon: <Users size={18} />, color: '#1DD1A1' },
  clay: { icon: <Layers size={18} />, color: '#FF6B35' },
  sendgrid: { icon: <Mail size={18} />, color: '#1A82E2' },
  mailgun: { icon: <Mail size={18} />, color: '#F06B54' },
  resend: { icon: <Mail size={18} />, color: '#000000' },
  instantly: { icon: <Zap size={18} />, color: '#5B5FC7' },
  smartlead: { icon: <Mail size={18} />, color: '#00C853' },
  'google-ads': { icon: <Megaphone size={18} />, color: '#4285F4' },
  'meta-ads': { icon: <Megaphone size={18} />, color: '#0081FB' },
  'linkedin-ads': { icon: <Megaphone size={18} />, color: '#0A66C2' },
  linkedin: { icon: <Share2 size={18} />, color: '#0A66C2' },
  twitter: { icon: <Share2 size={18} />, color: '#1DA1F2' },
  'google-analytics': { icon: <BarChart3 size={18} />, color: '#F9AB00' },
  mixpanel: { icon: <BarChart3 size={18} />, color: '#7856FF' },
  zapier: { icon: <Zap size={18} />, color: '#FF4A00' },
  make: { icon: <Box size={18} />, color: '#6D00CC' },
  n8n: { icon: <Wrench size={18} />, color: '#EA4B71' },
  stripe: { icon: <CreditCard size={18} />, color: '#635BFF' },
  'google-sheets': { icon: <FileText size={18} />, color: '#0F9D58' },
  airtable: { icon: <Database size={18} />, color: '#18BFFF' },
  notion: { icon: <FileText size={18} />, color: '#FFFFFF' },
  intercom: { icon: <MessageSquare size={18} />, color: '#286EFA' },
  calendly: { icon: <Calendar size={18} />, color: '#006BFF' },
  'cal-com': { icon: <Calendar size={18} />, color: '#292929' },
  bombora: { icon: <Radio size={18} />, color: '#00B4D8' },
  g2: { icon: <Target size={18} />, color: '#FF492C' },
  google_ads: { icon: <Megaphone size={18} />, color: '#4285F4' },
  facebook_ads: { icon: <Megaphone size={18} />, color: '#0081FB' },
  linkedin_ads: { icon: <Megaphone size={18} />, color: '#0A66C2' },
  google_analytics: { icon: <BarChart3 size={18} />, color: '#F9AB00' },
  google_sheets: { icon: <FileText size={18} />, color: '#0F9D58' },
  cal_com: { icon: <Calendar size={18} />, color: '#292929' },
  semrush: { icon: <Search size={18} />, color: '#FF642D' },
};

const categoryLabels: Record<string, string> = {
  crm: 'CRM', enrichment: 'Enrichment', email: 'Email', ads: 'Ads', social: 'Social',
  analytics: 'Analytics', seo: 'SEO', content: 'Content', scheduling: 'Scheduling',
  chat: 'Chat', intent: 'Intent', automation: 'Automation', storage: 'Storage',
  payments: 'Payments', browser: 'Browser', custom: 'Custom',
};

const connectors = [
  { id: 'hubspot', name: 'HubSpot', category: 'crm', authType: 'bearer', description: 'CRM, marketing, and sales platform' },
  { id: 'salesforce', name: 'Salesforce', category: 'crm', authType: 'oauth2', description: 'Enterprise CRM and cloud platform' },
  { id: 'pipedrive', name: 'Pipedrive', category: 'crm', authType: 'api_key', description: 'Sales-focused CRM for small teams' },
  { id: 'close', name: 'Close', category: 'crm', authType: 'api_key', description: 'CRM built for inside sales teams' },
  { id: 'copper', name: 'Copper', category: 'crm', authType: 'api_key', description: 'CRM for Google Workspace users' },
  { id: 'apollo', name: 'Apollo.io', category: 'enrichment', authType: 'api_key', description: 'B2B contact data and outreach platform' },
  { id: 'clearbit', name: 'Clearbit', category: 'enrichment', authType: 'api_key', description: 'Company and contact enrichment API' },
  { id: 'zoominfo', name: 'ZoomInfo', category: 'enrichment', authType: 'api_key', description: 'B2B intelligence platform' },
  { id: 'lusha', name: 'Lusha', category: 'enrichment', authType: 'api_key', description: 'B2B contact enrichment platform' },
  { id: 'clay', name: 'Clay', category: 'enrichment', authType: 'api_key', description: 'Data enrichment and outreach workspace' },
  { id: 'sendgrid', name: 'SendGrid', category: 'email', authType: 'api_key', description: 'Transactional and marketing email' },
  { id: 'mailgun', name: 'Mailgun', category: 'email', authType: 'api_key', description: 'Email API for developers' },
  { id: 'resend', name: 'Resend', category: 'email', authType: 'api_key', description: 'Email API for developers' },
  { id: 'instantly', name: 'Instantly', category: 'email', authType: 'api_key', description: 'Cold email outreach at scale' },
  { id: 'smartlead', name: 'Smartlead', category: 'email', authType: 'api_key', description: 'Cold email infrastructure' },
  { id: 'google_ads', name: 'Google Ads', category: 'ads', authType: 'oauth2', description: 'Search and display advertising' },
  { id: 'facebook_ads', name: 'Meta Ads', category: 'ads', authType: 'oauth2', description: 'Facebook and Instagram advertising' },
  { id: 'linkedin_ads', name: 'LinkedIn Ads', category: 'ads', authType: 'oauth2', description: 'B2B advertising on LinkedIn' },
  { id: 'linkedin', name: 'LinkedIn', category: 'social', authType: 'oauth2', description: 'Professional networking and outreach' },
  { id: 'twitter', name: 'X (Twitter)', category: 'social', authType: 'oauth2', description: 'Social media engagement' },
  { id: 'google_analytics', name: 'Google Analytics', category: 'analytics', authType: 'oauth2', description: 'Website traffic analytics' },
  { id: 'mixpanel', name: 'Mixpanel', category: 'analytics', authType: 'api_key', description: 'Product analytics platform' },
  { id: 'semrush', name: 'Semrush', category: 'seo', authType: 'api_key', description: 'SEO and competitor research' },
  { id: 'zapier', name: 'Zapier', category: 'automation', authType: 'api_key', description: 'Connect 6,000+ apps' },
  { id: 'make', name: 'Make', category: 'automation', authType: 'api_key', description: 'Visual automation platform' },
  { id: 'n8n', name: 'n8n', category: 'automation', authType: 'api_key', description: 'Self-hosted workflow automation' },
  { id: 'intercom', name: 'Intercom', category: 'chat', authType: 'bearer', description: 'Customer messaging platform' },
  { id: 'calendly', name: 'Calendly', category: 'scheduling', authType: 'oauth2', description: 'Meeting scheduling' },
  { id: 'cal_com', name: 'Cal.com', category: 'scheduling', authType: 'api_key', description: 'Open-source scheduling' },
  { id: 'bombora', name: 'Bombora', category: 'intent', authType: 'api_key', description: 'B2B intent data' },
  { id: 'g2', name: 'G2', category: 'intent', authType: 'api_key', description: 'Buyer intent signals' },
  { id: 'stripe', name: 'Stripe', category: 'payments', authType: 'api_key', description: 'Payment processing' },
  { id: 'google_sheets', name: 'Google Sheets', category: 'storage', authType: 'oauth2', description: 'Spreadsheet data source' },
  { id: 'airtable', name: 'Airtable', category: 'storage', authType: 'bearer', description: 'Spreadsheet-database hybrid' },
  { id: 'notion', name: 'Notion', category: 'storage', authType: 'bearer', description: 'All-in-one workspace' },
];

const categoryFilters = [
  { id: 'all', label: 'All' }, { id: 'crm', label: 'CRM' }, { id: 'enrichment', label: 'Enrichment' },
  { id: 'email', label: 'Email' }, { id: 'ads', label: 'Ads' }, { id: 'social', label: 'Social' },
  { id: 'analytics', label: 'Analytics' }, { id: 'automation', label: 'Automation' },
  { id: 'scheduling', label: 'Scheduling' }, { id: 'storage', label: 'Storage' },
  { id: 'chat', label: 'Chat' }, { id: 'intent', label: 'Intent' },
];

const connectedIds = new Set(['hubspot', 'apollo', 'sendgrid']);

export default function IntegrationsPage() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [showConnect, setShowConnect] = useState<string | null>(null);
  const [showCustom, setShowCustom] = useState(false);

  const filtered = connectors.filter((c) => {
    const matchesSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === 'all' || c.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const connected = filtered.filter((c) => connectedIds.has(c.id));
  const available = filtered.filter((c) => !connectedIds.has(c.id));
  const selectedConnector = connectors.find((c) => c.id === showConnect);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Integrations</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Connect any sales & marketing tool — 35+ pre-built, or create your own</p>
        </div>
        <Button variant="outline" onClick={() => setShowCustom(true)}>+ Custom API Connector</Button>
      </div>

      <div className="mb-6 space-y-4">
        <Input placeholder="Search integrations..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {categoryFilters.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-white/[0.03] text-[var(--muted)] hover:text-white border border-white/[0.06]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {connected.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Connected ({connected.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {connected.map((c) => (
              <Card key={c.id} hover>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: (connectorIcons[c.id]?.color || '#6B7280') + '15', color: connectorIcons[c.id]?.color || '#6B7280' }}>
                      {connectorIcons[c.id]?.icon || <Wrench size={18} />}
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm">{c.name}</h4>
                      <p className="text-xs text-[var(--muted)]">{categoryLabels[c.category]}</p>
                    </div>
                  </div>
                  <Badge variant="success">Connected</Badge>
                </div>
                <p className="text-xs text-[var(--muted)] mt-3 leading-relaxed">{c.description}</p>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline">Configure</Button>
                  <Button size="sm" variant="ghost">Disconnect</Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Available ({available.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {available.map((c) => (
            <Card key={c.id} hover onClick={() => setShowConnect(c.id)} padding="sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: (connectorIcons[c.id]?.color || '#6B7280') + '15', color: connectorIcons[c.id]?.color || '#6B7280' }}>
                  {connectorIcons[c.id]?.icon || <Wrench size={18} />}
                </div>
                <div>
                  <h4 className="font-semibold text-sm">{c.name}</h4>
                  <p className="text-[10px] text-[var(--muted)]">{categoryLabels[c.category]}</p>
                </div>
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed">{c.description}</p>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={!!showConnect} onClose={() => setShowConnect(null)} title={`Connect ${selectedConnector?.name ?? ''}`}>
        {selectedConnector && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: (connectorIcons[selectedConnector.id]?.color || '#6B7280') + '15', color: connectorIcons[selectedConnector.id]?.color || '#6B7280' }}>
                {connectorIcons[selectedConnector.id]?.icon || <Wrench size={18} />}
              </div>
              <div>
                <h3 className="font-bold">{selectedConnector.name}</h3>
                <p className="text-sm text-[var(--muted)]">{selectedConnector.description}</p>
              </div>
            </div>
            {selectedConnector.authType === 'oauth2' ? (
              <div className="text-center py-6">
                <p className="text-sm text-[var(--muted)] mb-4">Authorize Sales Parrot Agent to access your {selectedConnector.name} account.</p>
                <Button>Connect with {selectedConnector.name}</Button>
              </div>
            ) : (
              <>
                <Input label="API Key" type="password" placeholder={`Enter your ${selectedConnector.name} API key`} />
                <Input label="Display Name (optional)" placeholder={`e.g., ${selectedConnector.name} — Production`} />
              </>
            )}
            <div className="flex justify-end gap-3 mt-4">
              <Button variant="ghost" onClick={() => setShowConnect(null)}>Cancel</Button>
              <Button onClick={() => setShowConnect(null)}>Connect</Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog open={showCustom} onClose={() => setShowCustom(false)} title="Custom API Connector">
        <div className="space-y-4">
          <p className="text-sm text-[var(--muted)]">Connect any tool with a REST API. Define the base URL and auth — the agent uses it like any other integration.</p>
          <Input label="Connector Name" placeholder="e.g., My Internal CRM" />
          <Input label="Base URL" placeholder="https://api.example.com/v2" />
          <Input label="API Key / Token" type="password" placeholder="Enter authentication token" />
          <Input label="Description" placeholder="What does this API do?" />
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="ghost" onClick={() => setShowCustom(false)}>Cancel</Button>
            <Button onClick={() => setShowCustom(false)}>Create Connector</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
