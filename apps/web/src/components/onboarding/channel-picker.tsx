'use client';

import { useState } from 'react';
import { MessageSquare, Mail, Globe, Hash } from 'lucide-react';

const CHANNELS = [
  { id: 'slack', name: 'Slack', icon: <Hash size={18} />, description: 'Get briefings and approvals in Slack' },
  { id: 'whatsapp', name: 'WhatsApp', icon: <MessageSquare size={18} />, description: 'Quick mobile notifications and approvals' },
  { id: 'web', name: 'Web Dashboard', icon: <Globe size={18} />, description: 'Full dashboard experience in browser' },
  { id: 'email_digest', name: 'Email Digest', icon: <Mail size={18} />, description: 'Daily summary email with key metrics' },
];

interface ChannelPickerProps {
  onSubmit: (primary: string, secondary: string[]) => void;
}

export function ChannelPicker({ onSubmit }: ChannelPickerProps) {
  const [primary, setPrimary] = useState<string | null>(null);
  const [secondary, setSecondary] = useState<string[]>([]);

  const toggleSecondary = (id: string) => {
    if (id === primary) return;
    setSecondary((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const handlePrimarySelect = (id: string) => {
    setPrimary(id);
    setSecondary((prev) => prev.filter((s) => s !== id));
  };

  return (
    <div className="mt-3 space-y-3">
      <p className="text-xs text-[var(--muted)]">Pick your primary channel, then optionally add secondary ones.</p>

      <div className="space-y-2">
        {CHANNELS.map((channel) => {
          const isPrimary = primary === channel.id;
          const isSecondary = secondary.includes(channel.id);

          return (
            <div
              key={channel.id}
              className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer ${
                isPrimary
                  ? 'border-[var(--primary)] bg-[var(--primary)]/10'
                  : isSecondary
                    ? 'border-blue-500/50 bg-blue-500/5'
                    : 'border-[var(--card-border)] bg-[var(--card)] hover:border-[var(--primary)]/50'
              }`}
              onClick={() => {
                if (!primary) {
                  handlePrimarySelect(channel.id);
                } else if (isPrimary) {
                  // Don't allow deselecting primary by clicking
                } else {
                  toggleSecondary(channel.id);
                }
              }}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                isPrimary ? 'bg-[var(--primary)]/20 text-[var(--primary)]' : 'bg-white/5 text-[var(--muted)]'
              }`}>
                {channel.icon}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">{channel.name}</p>
                <p className="text-[10px] text-[var(--muted)]">{channel.description}</p>
              </div>
              <div className="shrink-0">
                {isPrimary && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--primary)] text-white text-[10px] font-bold">PRIMARY</span>
                )}
                {isSecondary && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-bold">SECONDARY</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {primary && (
        <button
          onClick={() => onSubmit(primary, secondary)}
          className="px-4 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] cursor-pointer transition-all"
        >
          Complete Setup
        </button>
      )}
    </div>
  );
}
