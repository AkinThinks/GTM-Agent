'use client';

import { useState } from 'react';
import { Copy, Check, Code2 } from 'lucide-react';
import { Card, Button } from '@/components/ui';

interface SnippetSetupProps {
  tenantId?: string;
}

export function SnippetSetup({ tenantId = 'YOUR_TENANT_ID' }: SnippetSetupProps) {
  const [copied, setCopied] = useState(false);

  const snippet = `<script src="https://app.salesparrot.com/js/sp-tracker.js" data-tenant="${tenantId}" async></script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = snippet;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Card>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center">
          <Code2 size={20} className="text-[var(--primary)]" />
        </div>
        <div>
          <h3 className="text-sm font-semibold">Tracking Snippet</h3>
          <p className="text-xs text-[var(--muted)]">Capture visitor sessions and form submissions</p>
        </div>
      </div>

      <p className="text-sm text-[var(--muted)] mb-3">
        Add this snippet to your website to automatically capture visitor sessions and form submissions.
        Place it just before the closing <code className="text-xs bg-white/[0.06] px-1.5 py-0.5 rounded">&lt;/body&gt;</code> tag.
      </p>

      <div className="relative group">
        <pre className="bg-[#0a0d1a] border border-white/[0.08] rounded-lg p-4 overflow-x-auto text-xs text-emerald-400 font-mono leading-relaxed">
          <code>{snippet}</code>
        </pre>
        <div className="absolute top-2 right-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="opacity-0 group-hover:opacity-100 transition-opacity"
          >
            {copied ? (
              <Check size={14} className="text-emerald-400" />
            ) : (
              <Copy size={14} />
            )}
            <span className="ml-1.5 text-xs">{copied ? 'Copied' : 'Copy'}</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
