'use client';

import { useState } from 'react';
import { Card, Button, Badge, EmptyState, Dialog, Input, Select } from '@/components/ui';
import { Search, BarChart3, Mail, Edit3, GitBranch, Timer, Bot, FileText, Globe, BookOpen, Settings } from 'lucide-react';

const demoPlaybooks = [
  {
    id: '1',
    name: 'Outbound Prospecting',
    description: 'Search for target contacts, enrich with company data, send personalized emails',
    category: 'outbound',
    isSystem: true,
    steps: [
      { type: 'search_contacts', name: 'Find ICP contacts' },
      { type: 'enrich_contact', name: 'Enrich with Apollo' },
      { type: 'condition', name: 'Check if email verified' },
      { type: 'send_email', name: 'Send personalized intro' },
    ],
    requiredIntegrations: ['hubspot', 'apollo', 'sendgrid'],
    runCount: 34,
  },
  {
    id: '2',
    name: 'Lead Qualification',
    description: 'Score inbound leads based on company size, funding, and tech stack',
    category: 'inbound',
    isSystem: true,
    steps: [
      { type: 'enrich_contact', name: 'Enrich lead data' },
      { type: 'agent_action', name: 'AI scoring analysis' },
      { type: 'update_contact', name: 'Update CRM score' },
      { type: 'condition', name: 'Score > 70?' },
      { type: 'send_email', name: 'Notify sales rep' },
    ],
    requiredIntegrations: ['apollo', 'hubspot'],
    runCount: 89,
  },
  {
    id: '3',
    name: 'Conference Follow-up',
    description: 'Post-event outreach sequence with personalized messaging based on booth interactions',
    category: 'outbound',
    isSystem: false,
    steps: [
      { type: 'search_contacts', name: 'Find event attendees' },
      { type: 'enrich_contact', name: 'Enrich contacts' },
      { type: 'send_email', name: 'Day 1: Thanks for stopping by' },
      { type: 'wait', name: 'Wait 3 days' },
      { type: 'send_email', name: 'Day 4: Share case study' },
      { type: 'wait', name: 'Wait 5 days' },
      { type: 'send_email', name: 'Day 9: Meeting request' },
    ],
    requiredIntegrations: ['hubspot', 'sendgrid'],
    runCount: 12,
  },
];

const stepIcons: Record<string, React.ReactNode> = {
  search_contacts: <Search size={14} />,
  enrich_contact: <BarChart3 size={14} />,
  send_email: <Mail size={14} />,
  update_contact: <Edit3 size={14} />,
  condition: <GitBranch size={14} />,
  wait: <Timer size={14} />,
  agent_action: <Bot size={14} />,
  create_task: <FileText size={14} />,
  webhook: <Globe size={14} />,
};

export default function PlaybooksPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold">Playbooks</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Reusable GTM workflows with step-by-step execution</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>New Playbook</Button>
      </div>

      {demoPlaybooks.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={28} />}
          title="No playbooks yet"
          description="Create reusable workflows that automate multi-step GTM tasks."
          action={<Button onClick={() => setShowCreate(true)}>Create Playbook</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {demoPlaybooks.map((pb) => (
            <Card key={pb.id} hover onClick={() => setExpanded(expanded === pb.id ? null : pb.id)}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{pb.name}</h3>
                    {pb.isSystem && <Badge variant="info">System</Badge>}
                    <Badge variant="default">{pb.category}</Badge>
                  </div>
                  <p className="text-sm text-[var(--muted)]">{pb.description}</p>
                </div>
                <div className="text-right shrink-0 ml-4">
                  <p className="text-lg font-bold">{pb.runCount}</p>
                  <p className="text-xs text-[var(--muted)]">runs</p>
                </div>
              </div>

              {/* Step Preview */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {pb.steps.map((step, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--background)] text-xs">
                    {stepIcons[step.type] ?? <Settings size={14} />} {step.name}
                  </span>
                ))}
              </div>

              {/* Expanded View */}
              {expanded === pb.id && (
                <div className="mt-4 pt-4 border-t border-[var(--card-border)]">
                  <h4 className="text-sm font-medium mb-3">Execution Steps</h4>
                  <div className="space-y-2">
                    {pb.steps.map((step, i) => (
                      <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-[var(--background)]">
                        <div className="w-7 h-7 rounded-full bg-indigo-500/10 flex items-center justify-center text-xs font-bold text-indigo-400">
                          {i + 1}
                        </div>
                        <span className="text-sm flex items-center gap-1">{stepIcons[step.type] ?? <Settings size={14} />} {step.name}</span>
                        <Badge variant="default" className="ml-auto">{step.type}</Badge>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4">
                    <p className="text-xs text-[var(--muted)] mb-2">Required Integrations</p>
                    <div className="flex gap-2">
                      {pb.requiredIntegrations.map((int) => (
                        <Badge key={int} variant="info">{int}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3 mt-4">
                    <Button size="sm">Run Playbook</Button>
                    <Button size="sm" variant="outline">Edit</Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreate} onClose={() => setShowCreate(false)} title="New Playbook">
        <div className="space-y-4">
          <Input label="Playbook Name" placeholder="e.g., Enterprise Outreach" />
          <Input label="Description" placeholder="Describe what this playbook does..." />
          <Select
            label="Category"
            value="outbound"
            onChange={() => {}}
            options={[
              { value: 'outbound', label: 'Outbound' },
              { value: 'inbound', label: 'Inbound' },
              { value: 'nurture', label: 'Nurture' },
              { value: 'internal', label: 'Internal' },
            ]}
          />
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={() => setShowCreate(false)}>Create Playbook</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
