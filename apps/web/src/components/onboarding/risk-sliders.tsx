'use client';

import { useState } from 'react';

interface RiskConfig {
  aggressiveness: number;
  approveFirstTouches: boolean;
  approveVips: boolean;
  approveNewChannels: boolean;
  dailyEmailCap: number;
  dailyLinkedInCap: number;
}

interface RiskSlidersProps {
  onSubmit: (config: RiskConfig) => void;
}

const AGGRESSIVENESS_LABELS = [
  'Very Conservative',
  'Conservative',
  'Balanced',
  'Aggressive',
  'Very Aggressive',
];

export function RiskSliders({ onSubmit }: RiskSlidersProps) {
  const [config, setConfig] = useState<RiskConfig>({
    aggressiveness: 3,
    approveFirstTouches: true,
    approveVips: true,
    approveNewChannels: true,
    dailyEmailCap: 50,
    dailyLinkedInCap: 25,
  });

  const update = (key: keyof RiskConfig, value: number | boolean) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="mt-3 space-y-4">
      {/* Aggressiveness slider */}
      <div>
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-[var(--muted)]">Aggressiveness</span>
          <span className="font-medium text-[var(--primary)]">
            {AGGRESSIVENESS_LABELS[config.aggressiveness - 1]}
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={5}
          value={config.aggressiveness}
          onChange={(e) => update('aggressiveness', parseInt(e.target.value))}
          className="w-full accent-[var(--primary)] cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-[var(--muted)]">
          <span>Safe</span>
          <span>Bold</span>
        </div>
      </div>

      {/* Approval toggles */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[var(--muted)]">Require approval for:</p>
        {[
          { key: 'approveFirstTouches' as const, label: 'First touches to new contacts' },
          { key: 'approveVips' as const, label: 'VIP / high-value contacts' },
          { key: 'approveNewChannels' as const, label: 'New communication channels' },
        ].map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={config[key] as boolean}
              onChange={(e) => update(key, e.target.checked)}
              className="accent-[var(--primary)] cursor-pointer"
            />
            <span className="text-sm">{label}</span>
          </label>
        ))}
      </div>

      {/* Daily caps */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-[var(--muted)] block mb-1">Daily email cap</label>
          <input
            type="number"
            min={0}
            max={500}
            value={config.dailyEmailCap}
            onChange={(e) => update('dailyEmailCap', parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm focus:outline-none focus:border-[var(--primary)]"
          />
        </div>
        <div>
          <label className="text-xs text-[var(--muted)] block mb-1">Daily LinkedIn cap</label>
          <input
            type="number"
            min={0}
            max={100}
            value={config.dailyLinkedInCap}
            onChange={(e) => update('dailyLinkedInCap', parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm focus:outline-none focus:border-[var(--primary)]"
          />
        </div>
      </div>

      <button
        onClick={() => onSubmit(config)}
        className="px-4 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] cursor-pointer transition-all"
      >
        Continue
      </button>
    </div>
  );
}
