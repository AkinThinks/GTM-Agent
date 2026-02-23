'use client';

import { useState } from 'react';
import { Dialog, Input, Button } from '@/components/ui';

interface ThresholdConfigProps {
  open: boolean;
  onClose: () => void;
  toolName: string;
  actionType: string;
  currentMaxDaily: number;
  currentMaxWeekly: number;
  onSave: (values: {
    toolName: string;
    actionType: string;
    maxDaily: number;
    maxWeekly: number;
  }) => void;
  saving?: boolean;
}

export function ThresholdConfig({
  open,
  onClose,
  toolName,
  actionType,
  currentMaxDaily,
  currentMaxWeekly,
  onSave,
  saving,
}: ThresholdConfigProps) {
  const [maxDaily, setMaxDaily] = useState(String(currentMaxDaily));
  const [maxWeekly, setMaxWeekly] = useState(String(currentMaxWeekly));

  const handleSave = () => {
    const daily = parseInt(maxDaily, 10);
    const weekly = parseInt(maxWeekly, 10);
    if (isNaN(daily) || isNaN(weekly) || daily < 0 || weekly < 0) return;
    onSave({ toolName, actionType, maxDaily: daily, maxWeekly: weekly });
  };

  return (
    <Dialog open={open} onClose={onClose} title={`Set Threshold — ${toolName}`}>
      <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
        <p className="text-sm text-[var(--muted)] mb-4">
          Configure daily and weekly usage limits for{' '}
          <span className="text-[var(--foreground)] font-medium">{toolName}</span>{' '}
          ({actionType}).
        </p>

        <div className="space-y-4">
          <Input
            label="Max Daily Usage"
            type="number"
            min={0}
            value={maxDaily}
            onChange={(e) => setMaxDaily(e.target.value)}
            placeholder="e.g. 100"
          />

          <Input
            label="Max Weekly Usage"
            type="number"
            min={0}
            value={maxWeekly}
            onChange={(e) => setMaxWeekly(e.target.value)}
            placeholder="e.g. 500"
          />

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[var(--muted)]">
              Warning Threshold
            </label>
            <p className="text-xs text-[var(--muted)]">
              Alert is triggered at 80% of the configured limit.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Save Threshold
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
