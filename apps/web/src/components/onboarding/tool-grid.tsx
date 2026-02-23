'use client';

import { useState } from 'react';

const TOOLS = [
  { id: 'hubspot', name: 'HubSpot', category: 'CRM', color: '#FF7A59' },
  { id: 'salesforce', name: 'Salesforce', category: 'CRM', color: '#00A1E0' },
  { id: 'pipedrive', name: 'Pipedrive', category: 'CRM', color: '#017737' },
  { id: 'apollo', name: 'Apollo', category: 'Enrichment', color: '#6C63FF' },
  { id: 'clay', name: 'Clay', category: 'Enrichment', color: '#4A90D9' },
  { id: 'zoominfo', name: 'ZoomInfo', category: 'Enrichment', color: '#00B2A9' },
  { id: 'linkedin', name: 'LinkedIn Sales Nav', category: 'Prospecting', color: '#0A66C2' },
  { id: 'sendgrid', name: 'SendGrid', category: 'Email', color: '#1A82E2' },
  { id: 'outreach', name: 'Outreach', category: 'Sequencing', color: '#5951FF' },
  { id: 'salesloft', name: 'Salesloft', category: 'Sequencing', color: '#0073E6' },
  { id: 'lemlist', name: 'Lemlist', category: 'Sequencing', color: '#5D5FEF' },
  { id: 'slack', name: 'Slack', category: 'Communication', color: '#E01E5A' },
  { id: 'gong', name: 'Gong', category: 'Analytics', color: '#7A4DFF' },
  { id: 'whatsapp', name: 'WhatsApp', category: 'Communication', color: '#25D366' },
];

interface ToolGridProps {
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function ToolGrid({ selected, onChange }: ToolGridProps) {
  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
      {TOOLS.map((tool) => {
        const isSelected = selected.includes(tool.id);
        return (
          <button
            key={tool.id}
            onClick={() => toggle(tool.id)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all cursor-pointer ${
              isSelected
                ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--foreground)]'
                : 'border-[var(--card-border)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--primary)]/50'
            }`}
          >
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: tool.color }}
            />
            <span className="truncate">{tool.name}</span>
          </button>
        );
      })}
    </div>
  );
}
