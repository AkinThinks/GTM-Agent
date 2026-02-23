'use client';

import { useState } from 'react';
import { Card, Button, Badge, Input, Dialog } from '@/components/ui';
import { Target, BarChart3, PenLine, Search, Radio, Zap, Bot, Mail, Edit3, GitBranch, Timer, Globe, FileText } from 'lucide-react';

type Difficulty = 'easy' | 'medium' | 'advanced';

interface TemplateVariable {
  name: string;
  type: string;
  required: boolean;
  default?: unknown;
  description: string;
}

interface TemplateStep {
  id: string;
  type: string;
  name: string;
}

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: React.ReactNode;
  estimatedMinutes: number;
  difficulty: Difficulty;
  tags: string[];
  requiredIntegrations: string[];
  variables: TemplateVariable[];
  steps: TemplateStep[];
}

const templates: Template[] = [
  {
    id: 'tpl_find_icp_matches',
    name: 'Find Companies Matching My ICP',
    description: 'Search for companies that match your ideal customer profile, enrich with contact details, and save to your CRM.',
    category: 'prospecting',
    icon: <Target size={20} />,
    estimatedMinutes: 2,
    difficulty: 'easy',
    tags: ['prospecting', 'enrichment', 'quick-win'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'icp_description', type: 'string', required: true, description: 'Describe your ideal customer (e.g., "VP Sales at B2B SaaS companies, 50-500 employees, Series A-C funded")' },
      { name: 'company_count', type: 'number', required: false, default: 10, description: 'Number of companies to find' },
      { name: 'location', type: 'string', required: false, default: 'United States', description: 'Target location' },
    ],
    steps: [
      { id: 'search', type: 'search_contacts', name: 'Search for ICP matches' },
      { id: 'enrich', type: 'enrich_contact', name: 'Enrich with company details' },
      { id: 'score', type: 'agent_action', name: 'AI scores each prospect on fit' },
    ],
  },
  {
    id: 'tpl_enrich_contacts',
    name: 'Enrich Contacts with Verified Emails',
    description: 'Take a list of names or companies and find verified email addresses, phone numbers, and company data.',
    category: 'enrichment',
    icon: <BarChart3 size={20} />,
    estimatedMinutes: 3,
    difficulty: 'easy',
    tags: ['enrichment', 'email-verification', 'quick-win'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'contacts', type: 'string', required: true, description: 'Paste a list of names and companies (one per line)' },
      { name: 'enrich_fields', type: 'string', required: false, default: 'email,phone,title,company_size,funding', description: 'Fields to enrich' },
    ],
    steps: [
      { id: 'parse', type: 'agent_action', name: 'Parse contact list' },
      { id: 'enrich', type: 'enrich_contact', name: 'Enrich each contact via Apollo' },
      { id: 'verify', type: 'agent_action', name: 'Verify emails and compile results' },
    ],
  },
  {
    id: 'tpl_research_outreach',
    name: 'Draft Personalized Outreach',
    description: 'Research each prospect deeply, find personalization angles, then draft emails that reference specific findings. No generic "AI slop."',
    category: 'outreach',
    icon: <PenLine size={20} />,
    estimatedMinutes: 5,
    difficulty: 'medium',
    tags: ['outreach', 'personalization', 'research-first', 'quick-win'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'prospects', type: 'string', required: true, description: 'List of prospects (name + company, one per line)' },
      { name: 'your_product', type: 'string', required: true, description: 'What your product does and who it helps (1-2 sentences)' },
      { name: 'tone', type: 'string', required: false, default: 'professional but conversational', description: 'Email tone' },
    ],
    steps: [
      { id: 'parse', type: 'agent_action', name: 'Parse prospect list' },
      { id: 'research', type: 'agent_action', name: 'Deep research each prospect' },
      { id: 'enrich', type: 'enrich_contact', name: 'Enrich with verified emails' },
      { id: 'draft', type: 'agent_action', name: 'Draft personalized emails' },
    ],
  },
  {
    id: 'tpl_company_brief',
    name: 'Research a Company Before My Meeting',
    description: 'Get a comprehensive one-page brief: what they do, recent news, key people, tech stack, pain points, and talking points.',
    category: 'research',
    icon: <Search size={20} />,
    estimatedMinutes: 1,
    difficulty: 'easy',
    tags: ['research', 'meetings', 'quick-win'],
    requiredIntegrations: [],
    variables: [
      { name: 'company_name', type: 'string', required: true, description: 'Company name (e.g., "Stripe")' },
      { name: 'contact_name', type: 'string', required: false, description: 'Name of the person you\'re meeting (optional)' },
      { name: 'meeting_context', type: 'string', required: false, description: 'What\'s the meeting about?' },
    ],
    steps: [
      { id: 'research', type: 'agent_action', name: 'Research company thoroughly' },
      { id: 'enrich', type: 'enrich_contact', name: 'Enrich meeting contact' },
      { id: 'compile', type: 'agent_action', name: 'Compile meeting brief' },
    ],
  },
  {
    id: 'tpl_buying_signals',
    name: 'Monitor Accounts for Buying Signals',
    description: 'Watch target accounts for job changes, funding rounds, new hires, tech stack changes, and other buying signals.',
    category: 'monitoring',
    icon: <Radio size={20} />,
    estimatedMinutes: 3,
    difficulty: 'medium',
    tags: ['signals', 'monitoring', 'intent', 'accounts'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'accounts', type: 'string', required: true, description: 'List of company names to monitor (one per line)' },
      { name: 'signal_types', type: 'string', required: false, default: 'funding,hiring,leadership_change,tech_stack,product_launch', description: 'Types of signals to watch for' },
    ],
    steps: [
      { id: 'parse', type: 'agent_action', name: 'Parse account list' },
      { id: 'scan', type: 'agent_action', name: 'Scan for buying signals' },
      { id: 'enrich', type: 'enrich_contact', name: 'Enrich contacts at hot accounts' },
      { id: 'notify', type: 'webhook', name: 'Send signal alerts' },
    ],
  },
];

const categories = [
  { id: 'all', label: 'All Templates' },
  { id: 'prospecting', label: 'Prospecting' },
  { id: 'enrichment', label: 'Enrichment' },
  { id: 'outreach', label: 'Outreach' },
  { id: 'research', label: 'Research' },
  { id: 'monitoring', label: 'Monitoring' },
];

const difficultyColors: Record<Difficulty, string> = {
  easy: 'bg-emerald-500/10 text-emerald-400',
  medium: 'bg-amber-500/10 text-amber-400',
  advanced: 'bg-red-500/10 text-red-400',
};

const stepIcons: Record<string, React.ReactNode> = {
  search_contacts: <Search size={12} />,
  enrich_contact: <BarChart3 size={12} />,
  send_email: <Mail size={12} />,
  update_contact: <Edit3 size={12} />,
  condition: <GitBranch size={12} />,
  wait: <Timer size={12} />,
  agent_action: <Bot size={12} />,
  create_task: <FileText size={12} />,
  webhook: <Globe size={12} />,
};

export default function TemplatesPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [runTemplate, setRunTemplate] = useState<Template | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});

  const filtered = activeCategory === 'all'
    ? templates
    : templates.filter((t) => t.category === activeCategory);

  const handleRun = (template: Template) => {
    const defaults: Record<string, string> = {};
    template.variables.forEach((v) => {
      if (v.default !== undefined) defaults[v.name] = String(v.default);
    });
    setFormValues(defaults);
    setRunTemplate(template);
  };

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-bold" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
          Template Library
        </h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          Ready-to-run GTM playbooks. Pick a template, fill in the blanks, and let your agent do the work.
        </p>
      </div>

      {/* Category filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeCategory === cat.id
                ? 'bg-[var(--primary)] text-white'
                : 'bg-[var(--card)] text-[var(--muted)] hover:text-[var(--foreground)] border border-[var(--card-border)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Quick wins banner */}
      <Card padding="sm" className="mb-6 border-[#FF6B35]/20 bg-[#FF6B35]/[0.03]">
        <div className="flex items-center gap-3">
          <span className="text-lg text-[#FF6B35]"><Zap size={18} /></span>
          <div>
            <p className="text-sm font-medium">Quick Wins</p>
            <p className="text-xs text-[var(--muted)]">Templates marked as &quot;easy&quot; take under 3 minutes and require minimal setup. Start here.</p>
          </div>
        </div>
      </Card>

      {/* Template grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((template) => (
          <Card key={template.id} hover className="flex flex-col">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] shrink-0">
                {template.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm leading-tight">{template.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${difficultyColors[template.difficulty]}`}>
                    {template.difficulty}
                  </span>
                  <span className="text-[10px] text-[var(--muted)]">~{template.estimatedMinutes} min</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-[var(--muted)] mb-3 flex-1">{template.description}</p>

            {/* Steps preview */}
            <div className="flex flex-wrap gap-1 mb-3">
              {template.steps.map((step) => (
                <span key={step.id} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--background)] text-[10px]">
                  {stepIcons[step.type] ?? <Zap size={12} />} {step.name}
                </span>
              ))}
            </div>

            {/* Required integrations */}
            {template.requiredIntegrations.length > 0 && (
              <div className="flex items-center gap-1.5 mb-3">
                <span className="text-[10px] text-[var(--muted)]">Requires:</span>
                {template.requiredIntegrations.map((int) => (
                  <Badge key={int} variant="info">{int}</Badge>
                ))}
              </div>
            )}

            <Button size="sm" onClick={() => handleRun(template)} className="w-full">
              Run Template
            </Button>
          </Card>
        ))}
      </div>

      {/* Run Template Dialog */}
      <Dialog
        open={!!runTemplate}
        onClose={() => setRunTemplate(null)}
        title={runTemplate ? `Run: ${runTemplate.name}` : ''}
      >
        {runTemplate && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)]">
                {runTemplate.icon}
              </div>
              <div>
                <p className="text-sm text-[var(--muted)]">{runTemplate.description}</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">~{runTemplate.estimatedMinutes} min to complete</p>
              </div>
            </div>

            {/* Variable inputs */}
            {runTemplate.variables.map((variable) => (
              <div key={variable.name}>
                {variable.type === 'string' && variable.description.toLowerCase().includes('list') ? (
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-[var(--muted)]">
                      {variable.description}
                      {variable.required && <span className="text-red-400 ml-1">*</span>}
                    </label>
                    <textarea
                      className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm focus:outline-none focus:border-[var(--primary)] min-h-[80px] resize-none"
                      placeholder={variable.description}
                      value={formValues[variable.name] ?? ''}
                      onChange={(e) => setFormValues({ ...formValues, [variable.name]: e.target.value })}
                    />
                  </div>
                ) : (
                  <Input
                    label={`${variable.description}${variable.required ? ' *' : ''}`}
                    placeholder={variable.default ? String(variable.default) : variable.description}
                    value={formValues[variable.name] ?? ''}
                    onChange={(e) => setFormValues({ ...formValues, [variable.name]: e.target.value })}
                  />
                )}
              </div>
            ))}

            {/* Steps preview */}
            <div className="pt-2 border-t border-[var(--card-border)]">
              <p className="text-xs font-medium text-[var(--muted)] mb-2">This template will:</p>
              <div className="space-y-1">
                {runTemplate.steps.map((step, i) => (
                  <div key={step.id} className="flex items-center gap-2 text-xs">
                    <span className="w-5 h-5 rounded-full bg-[var(--primary)]/10 flex items-center justify-center text-[10px] font-bold text-[var(--primary)]">
                      {i + 1}
                    </span>
                    <span className="inline-flex items-center gap-1">{stepIcons[step.type] ?? <Zap size={12} />} {step.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-4">
              <Button variant="ghost" onClick={() => setRunTemplate(null)}>Cancel</Button>
              <Button onClick={() => {
                // In production this triggers the playbook engine
                setRunTemplate(null);
                // Navigate to runs page to show progress
                window.location.href = '/dashboard/runs';
              }}>
                Run Now
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
