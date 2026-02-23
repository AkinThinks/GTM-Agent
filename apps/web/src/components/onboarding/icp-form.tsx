'use client';

import { useState } from 'react';
import { Button, Spinner } from '@/components/ui';
import { Sparkles } from 'lucide-react';

interface IcpStructured {
  titles: string[];
  industries: string[];
  companySize: string;
  geography: string;
  additionalCriteria: string[];
}

interface IcpFormProps {
  onSubmit: (raw: string, structured?: IcpStructured) => void;
  isParsingIcp?: boolean;
  parsedIcp?: IcpStructured | null;
}

export function IcpForm({ onSubmit, isParsingIcp, parsedIcp }: IcpFormProps) {
  const [raw, setRaw] = useState('');

  return (
    <div className="mt-3 space-y-3">
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder="e.g., VP of Sales at B2B SaaS companies with 50-500 employees in the US, preferably Series A-C funded, using HubSpot or Salesforce..."
        className="w-full px-4 py-3 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm focus:outline-none focus:border-[var(--primary)] min-h-[100px] resize-none"
      />

      <Button
        onClick={() => onSubmit(raw)}
        disabled={!raw.trim() || isParsingIcp}
        size="sm"
      >
        {isParsingIcp ? (
          <>
            <Spinner className="mr-2" /> Parsing with AI...
          </>
        ) : (
          <>
            <Sparkles size={14} className="mr-2" /> Parse ICP
          </>
        )}
      </Button>

      {/* Show structured ICP */}
      {parsedIcp && (
        <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 space-y-2">
          <p className="text-xs font-semibold text-emerald-400">Parsed ICP</p>
          {parsedIcp.titles.length > 0 && (
            <div>
              <span className="text-[10px] uppercase text-[var(--muted)]">Titles</span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {parsedIcp.titles.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] text-xs">{t}</span>
                ))}
              </div>
            </div>
          )}
          {parsedIcp.industries.length > 0 && (
            <div>
              <span className="text-[10px] uppercase text-[var(--muted)]">Industries</span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {parsedIcp.industries.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-xs">{t}</span>
                ))}
              </div>
            </div>
          )}
          {parsedIcp.companySize && (
            <div>
              <span className="text-[10px] uppercase text-[var(--muted)]">Company Size</span>
              <p className="text-xs text-[var(--foreground)]">{parsedIcp.companySize}</p>
            </div>
          )}
          {parsedIcp.geography && (
            <div>
              <span className="text-[10px] uppercase text-[var(--muted)]">Geography</span>
              <p className="text-xs text-[var(--foreground)]">{parsedIcp.geography}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
