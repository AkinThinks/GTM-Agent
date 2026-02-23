'use client';

import { X, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui';

interface AlertBannerProps {
  id: string;
  toolName: string;
  actionType: string;
  currentCount: number;
  threshold: number;
  severity: 'warning' | 'exceeded';
  onDismiss: (id: string) => void;
  dismissing?: boolean;
}

export function AlertBanner({
  id,
  toolName,
  actionType,
  currentCount,
  threshold,
  severity,
  onDismiss,
  dismissing,
}: AlertBannerProps) {
  const isExceeded = severity === 'exceeded';
  const bgColor = isExceeded
    ? 'bg-red-500/10 border-red-500/30'
    : 'bg-amber-500/10 border-amber-500/30';
  const textColor = isExceeded ? 'text-red-400' : 'text-amber-400';
  const label = isExceeded ? 'Limit exceeded' : 'Approaching limit';

  return (
    <div
      className={`flex items-center justify-between gap-4 px-4 py-3 rounded-lg border ${bgColor}`}
      style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-2 h-2 rounded-full shrink-0 ${
            isExceeded ? 'bg-red-400' : 'bg-amber-400'
          }`}
        />
        <div className="min-w-0">
          <p className={`text-sm font-medium ${textColor}`}>
            {toolName} &middot; {label}
          </p>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            {currentCount} of {threshold} daily limit used ({actionType})
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <a
          href="/dashboard/marketplace"
          className="text-xs text-[var(--primary)] hover:underline flex items-center gap-1"
        >
          View alternatives
          <ExternalLink size={12} />
        </a>
        <button
          onClick={() => onDismiss(id)}
          disabled={dismissing}
          className="p-1 rounded hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 cursor-pointer disabled:opacity-50"
          aria-label="Dismiss alert"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
