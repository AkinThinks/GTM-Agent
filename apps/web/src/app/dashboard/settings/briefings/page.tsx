'use client';

import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Input, Select, Skeleton, SkeletonCard, useToast } from '@/components/ui';
import { ArrowLeft, Sun, Moon, CalendarDays, Play, Save } from 'lucide-react';
import Link from 'next/link';

const DAY_OPTIONS = [
  { value: '0', label: 'Sunday' },
  { value: '1', label: 'Monday' },
  { value: '2', label: 'Tuesday' },
  { value: '3', label: 'Wednesday' },
  { value: '4', label: 'Thursday' },
  { value: '5', label: 'Friday' },
  { value: '6', label: 'Saturday' },
];

const TIMEZONE_OPTIONS = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'GMT (London)' },
  { value: 'Europe/Berlin', label: 'CET (Berlin)' },
  { value: 'Europe/Paris', label: 'CET (Paris)' },
  { value: 'Asia/Tokyo', label: 'JST (Tokyo)' },
  { value: 'Asia/Shanghai', label: 'CST (Shanghai)' },
  { value: 'Australia/Sydney', label: 'AEST (Sydney)' },
  { value: 'UTC', label: 'UTC' },
];

export default function BriefingSettingsPage() {
  const { toast } = useToast();

  const settings = trpc.briefings.getSettings.useQuery();
  const utils = trpc.useUtils();

  // Local form state
  const [morningEnabled, setMorningEnabled] = useState(true);
  const [morningTime, setMorningTime] = useState('08:00');
  const [eveningEnabled, setEveningEnabled] = useState(false);
  const [eveningTime, setEveningTime] = useState('18:00');
  const [weeklyEnabled, setWeeklyEnabled] = useState(false);
  const [weeklyDay, setWeeklyDay] = useState('1');
  const [weeklyTime, setWeeklyTime] = useState('09:00');
  const [timezone, setTimezone] = useState('America/New_York');
  const [initialized, setInitialized] = useState(false);

  // Sync from server
  useEffect(() => {
    if (settings.data && !initialized) {
      setMorningEnabled(settings.data.morningEnabled ?? true);
      setMorningTime(settings.data.morningTime ?? '08:00');
      setEveningEnabled(settings.data.eveningEnabled ?? false);
      setEveningTime(settings.data.eveningTime ?? '18:00');
      setWeeklyEnabled(settings.data.weeklyEnabled ?? false);
      setWeeklyDay(String(settings.data.weeklyDay ?? 1));
      setWeeklyTime(settings.data.weeklyTime ?? '09:00');
      setTimezone(settings.data.timezone ?? 'America/New_York');
      setInitialized(true);
    }
  }, [settings.data, initialized]);

  const updateSettings = trpc.briefings.updateSettings.useMutation({
    onSuccess: () => {
      utils.briefings.getSettings.invalidate();
      toast('success', 'Briefing settings saved');
    },
    onError: () => {
      toast('error', 'Failed to save settings');
    },
  });

  const generateByType = trpc.briefings.generateByType.useMutation({
    onSuccess: (_, variables) => {
      toast('success', `${variables.type.charAt(0).toUpperCase() + variables.type.slice(1)} briefing generated`);
    },
    onError: () => {
      toast('error', 'Failed to generate briefing');
    },
  });

  const handleSave = () => {
    updateSettings.mutate({
      morningEnabled,
      morningTime,
      eveningEnabled,
      eveningTime,
      weeklyEnabled,
      weeklyDay: parseInt(weeklyDay, 10),
      weeklyTime,
      timezone,
    });
  };

  const isLoading = settings.isLoading;

  return (
    <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/settings"
            className="p-2 rounded-lg hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h2 className="text-2xl font-bold">Briefing Schedule</h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              Configure when your agent sends briefings
            </p>
          </div>
        </div>
        <Button onClick={handleSave} loading={updateSettings.isPending}>
          <Save size={14} className="mr-2" />
          Save Settings
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4 max-w-2xl">
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <div className="space-y-4 max-w-2xl">
          {/* Morning Briefing */}
          <Card>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                  <Sun size={18} className="text-amber-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Morning Briefing</h4>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    Start your day with pipeline updates and action items
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={morningEnabled}
                onChange={setMorningEnabled}
              />
            </div>
            {morningEnabled && (
              <div className="mt-4 pl-13 flex items-center gap-4">
                <Input
                  label="Time"
                  type="time"
                  value={morningTime}
                  onChange={(e) => setMorningTime(e.target.value)}
                  className="max-w-[160px]"
                />
                <div className="pt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateByType.mutate({ type: 'morning' })}
                    loading={generateByType.isPending}
                  >
                    <Play size={12} className="mr-1" />
                    Generate Now
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Evening Briefing */}
          <Card>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
                  <Moon size={18} className="text-indigo-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Evening Briefing</h4>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    End your day with a recap of what happened
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={eveningEnabled}
                onChange={setEveningEnabled}
              />
            </div>
            {eveningEnabled && (
              <div className="mt-4 pl-13 flex items-center gap-4">
                <Input
                  label="Time"
                  type="time"
                  value={eveningTime}
                  onChange={(e) => setEveningTime(e.target.value)}
                  className="max-w-[160px]"
                />
                <div className="pt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateByType.mutate({ type: 'evening' })}
                    loading={generateByType.isPending}
                  >
                    <Play size={12} className="mr-1" />
                    Generate Now
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Weekly Briefing */}
          <Card>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                  <CalendarDays size={18} className="text-[var(--primary)]" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Weekly Briefing</h4>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    Weekly trend analysis and strategic recommendations
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={weeklyEnabled}
                onChange={setWeeklyEnabled}
              />
            </div>
            {weeklyEnabled && (
              <div className="mt-4 pl-13 flex flex-wrap items-center gap-4">
                <Select
                  label="Day"
                  value={weeklyDay}
                  onChange={setWeeklyDay}
                  options={DAY_OPTIONS}
                  className="max-w-[160px]"
                />
                <Input
                  label="Time"
                  type="time"
                  value={weeklyTime}
                  onChange={(e) => setWeeklyTime(e.target.value)}
                  className="max-w-[160px]"
                />
                <div className="pt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateByType.mutate({ type: 'weekly' })}
                    loading={generateByType.isPending}
                  >
                    <Play size={12} className="mr-1" />
                    Generate Now
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Timezone */}
          <Card>
            <h4 className="font-semibold text-sm mb-3">Timezone</h4>
            <Select
              label="All briefing times use this timezone"
              value={timezone}
              onChange={setTimezone}
              options={TIMEZONE_OPTIONS}
            />
          </Card>
        </div>
      )}
    </div>
  );
}

/* ─── Toggle Switch (inline) ──────────────────────────────────────── */

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full shrink-0 transition-colors duration-200 cursor-pointer ${
        checked ? 'bg-[var(--primary)]' : 'bg-[var(--card-border)]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-200 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
