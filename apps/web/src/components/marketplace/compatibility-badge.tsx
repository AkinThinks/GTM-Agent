'use client';

interface CompatibilityBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
}

const scoreColors: Record<number, string> = {
  5: 'bg-emerald-400',
  4: 'bg-teal-400',
  3: 'bg-amber-400',
  2: 'bg-orange-400',
  1: 'bg-red-400',
};

const scoreTextColors: Record<number, string> = {
  5: 'text-emerald-400',
  4: 'text-teal-400',
  3: 'text-amber-400',
  2: 'text-orange-400',
  1: 'text-red-400',
};

const dotSizes: Record<string, string> = {
  sm: 'w-1.5 h-1.5',
  md: 'w-2 h-2',
  lg: 'w-2.5 h-2.5',
};

const textSizes: Record<string, string> = {
  sm: 'text-[10px]',
  md: 'text-xs',
  lg: 'text-sm',
};

export function CompatibilityBadge({ score, size = 'md' }: CompatibilityBadgeProps) {
  const clampedScore = Math.max(1, Math.min(5, Math.round(score)));
  const filledColor = scoreColors[clampedScore] ?? scoreColors[3];
  const textColor = scoreTextColors[clampedScore] ?? scoreTextColors[3];
  const dotSize = dotSizes[size];
  const textSize = textSizes[size];

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            className={`rounded-full ${dotSize} ${
              i < clampedScore ? filledColor : 'bg-white/10'
            }`}
          />
        ))}
      </div>
      <span className={`font-semibold ${textSize} ${textColor}`}>
        {clampedScore}/5
      </span>
    </div>
  );
}
