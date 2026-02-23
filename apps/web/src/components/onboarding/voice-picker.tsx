'use client';

import { useState } from 'react';

const VOICE_STYLES = [
  { id: 'sharp_founder', label: 'Sharp Founder', description: 'Direct, confident, data-driven. Gets to the point fast.' },
  { id: 'friendly_educator', label: 'Friendly Educator', description: 'Warm, helpful, explains value clearly. Builds trust.' },
  { id: 'no_bs_operator', label: 'No-BS Operator', description: 'Blunt, efficient, results-focused. Zero fluff.' },
  { id: 'professional_enterprise', label: 'Professional Enterprise', description: 'Polished, formal, brand-safe. Suits large org outreach.' },
];

interface VoicePickerProps {
  onSubmit: (style: string, samples: string[]) => void;
}

export function VoicePicker({ onSubmit }: VoicePickerProps) {
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [samples, setSamples] = useState('');
  const [mode, setMode] = useState<'style' | 'samples'>('style');

  const handleSubmit = () => {
    if (mode === 'samples' && samples.trim()) {
      onSubmit('custom', [samples.trim()]);
    } else if (selectedStyle) {
      onSubmit(selectedStyle, []);
    }
  };

  return (
    <div className="mt-3 space-y-3">
      {/* Mode toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('style')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            mode === 'style'
              ? 'bg-[var(--primary)] text-white'
              : 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--muted)]'
          }`}
        >
          Pick a style
        </button>
        <button
          onClick={() => setMode('samples')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
            mode === 'samples'
              ? 'bg-[var(--primary)] text-white'
              : 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--muted)]'
          }`}
        >
          Paste samples
        </button>
      </div>

      {mode === 'style' ? (
        <div className="grid grid-cols-2 gap-2">
          {VOICE_STYLES.map((style) => (
            <button
              key={style.id}
              onClick={() => setSelectedStyle(style.id)}
              className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                selectedStyle === style.id
                  ? 'border-[var(--primary)] bg-[var(--primary)]/10'
                  : 'border-[var(--card-border)] bg-[var(--card)] hover:border-[var(--primary)]/50'
              }`}
            >
              <p className="text-sm font-semibold">{style.label}</p>
              <p className="text-[10px] text-[var(--muted)] mt-1">{style.description}</p>
            </button>
          ))}
        </div>
      ) : (
        <textarea
          value={samples}
          onChange={(e) => setSamples(e.target.value)}
          placeholder="Paste an email, LinkedIn message, or any outreach you've written that represents your voice..."
          className="w-full px-4 py-3 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm focus:outline-none focus:border-[var(--primary)] min-h-[100px] resize-none"
        />
      )}

      <button
        onClick={handleSubmit}
        disabled={mode === 'style' ? !selectedStyle : !samples.trim()}
        className="px-4 py-2 rounded-lg bg-[var(--primary)] text-white text-sm font-medium hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer transition-all"
      >
        Continue
      </button>
    </div>
  );
}
