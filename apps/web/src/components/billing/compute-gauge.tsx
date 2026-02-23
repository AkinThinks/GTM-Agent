'use client';

interface ComputeGaugeProps {
  usedMinutes: number;
  limitMinutes: number;
  activeSessions: number;
}

function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m.toString().padStart(2, '0')}m`;
}

export function ComputeGauge({ usedMinutes, limitMinutes, activeSessions }: ComputeGaugeProps) {
  const percent = limitMinutes > 0 ? Math.min(100, (usedMinutes / limitMinutes) * 100) : 0;

  // Color based on usage percentage
  const gaugeColor =
    percent > 95 ? '#ef4444' : percent > 80 ? '#f59e0b' : '#14B8A6';

  // SVG arc parameters
  const size = 200;
  const strokeWidth = 14;
  const center = size / 2;
  const radius = center - strokeWidth;

  // We draw a 270-degree arc (3/4 of a circle), starting from bottom-left
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75; // 270 degrees
  const filledLength = arcLength * (percent / 100);
  const emptyLength = arcLength - filledLength;

  // Start angle: 135 degrees (bottom-left), end angle: 405 degrees (bottom-right)
  const startAngle = 135;

  return (
    <div
      className="flex flex-col items-center"
      style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--card-border)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          strokeDashoffset={-(circumference - arcLength) / 2 - circumference * 0.125}
          transform={`rotate(${startAngle} ${center} ${center})`}
          style={{ transform: `rotate(${startAngle}deg)`, transformOrigin: 'center' }}
        />

        {/* Filled arc */}
        {percent > 0 && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={gaugeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference - filledLength}`}
            strokeDashoffset={-(circumference - arcLength) / 2 - circumference * 0.125}
            style={{
              transform: `rotate(${startAngle}deg)`,
              transformOrigin: 'center',
              transition: 'stroke-dasharray 0.5s ease, stroke 0.3s ease',
            }}
          />
        )}

        {/* Center text — used time */}
        <text
          x={center}
          y={center - 10}
          textAnchor="middle"
          fill="var(--foreground)"
          fontSize="22"
          fontWeight="700"
          fontFamily="'Stack Sans Notch', sans-serif"
        >
          {formatMinutes(usedMinutes)}
        </text>

        {/* Center text — separator */}
        <text
          x={center}
          y={center + 10}
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="13"
          fontFamily="'Stack Sans Notch', sans-serif"
        >
          of {limitMinutes > 0 ? formatMinutes(limitMinutes) : 'Unlimited'}
        </text>

        {/* Percentage */}
        <text
          x={center}
          y={center + 32}
          textAnchor="middle"
          fill={gaugeColor}
          fontSize="13"
          fontWeight="600"
          fontFamily="'Stack Sans Notch', sans-serif"
        >
          {Math.round(percent)}% used
        </text>
      </svg>

      {/* Active sessions indicator */}
      <div className="flex items-center gap-2 mt-2">
        <div
          className={`w-2 h-2 rounded-full ${
            activeSessions > 0 ? 'bg-emerald-400' : 'bg-[var(--muted)]'
          }`}
        />
        <span className="text-sm text-[var(--muted)]">
          {activeSessions} active session{activeSessions !== 1 ? 's' : ''}
        </span>
      </div>
    </div>
  );
}
