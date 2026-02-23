'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, SkeletonCard, useToast } from '@/components/ui';
import { Activity, Settings2 } from 'lucide-react';
import { AlertBanner } from '@/components/tool-usage/alert-banner';
import { ThresholdConfig } from '@/components/tool-usage/threshold-config';

interface ThresholdDialog {
  toolName: string;
  actionType: string;
  maxDaily: number;
  maxWeekly: number;
}

export default function ToolUsagePage() {
  const { toast } = useToast();
  const [thresholdDialog, setThresholdDialog] = useState<ThresholdDialog | null>(null);

  const dailyUsage = trpc.toolUsage.getDailyUsage.useQuery();
  const thresholds = trpc.toolUsage.getThresholds.useQuery();
  const alerts = trpc.toolUsage.getAlerts.useQuery();

  const utils = trpc.useUtils();

  const dismissAlert = trpc.toolUsage.dismissAlert.useMutation({
    onSuccess: () => {
      utils.toolUsage.getAlerts.invalidate();
      toast('success', 'Alert dismissed');
    },
    onError: () => {
      toast('error', 'Failed to dismiss alert');
    },
  });

  const updateThreshold = trpc.toolUsage.updateThreshold.useMutation({
    onSuccess: () => {
      utils.toolUsage.getThresholds.invalidate();
      setThresholdDialog(null);
      toast('success', 'Threshold updated');
    },
    onError: () => {
      toast('error', 'Failed to update threshold');
    },
  });

  // Group usage records by tool
  const usageByTool = (dailyUsage.data ?? []).reduce<
    Record<string, { toolName: string; actionType: string; count: number; period: string }[]>
  >((acc, record) => {
    const key = `${record.toolName}__${record.actionType}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(record);
    return acc;
  }, {});

  // Build card data
  const toolCards = Object.entries(usageByTool).map(([key, records]) => {
    const { toolName, actionType } = records[0]!;
    const dailyCount = records.reduce((sum, r) => sum + (r.count ?? 0), 0);

    // Find matching threshold
    const threshold = (thresholds.data ?? []).find(
      (t) => t.toolName === toolName && t.actionType === actionType,
    );

    const maxDaily = threshold?.maxDaily ?? 0;
    const maxWeekly = threshold?.maxWeekly ?? 0;
    const usagePercent = maxDaily > 0 ? Math.min(100, (dailyCount / maxDaily) * 100) : 0;

    return {
      key,
      toolName,
      actionType,
      dailyCount,
      maxDaily,
      maxWeekly,
      usagePercent,
    };
  });

  // Parse alert data for banners
  const alertBanners = (alerts.data ?? []).map((alert) => ({
    id: alert.id,
    toolName: alert.toolName,
    actionType: alert.actionType,
    currentCount: alert.currentCount,
    threshold: alert.threshold,
    severity: (alert.alertType === 'exceeded' ? 'exceeded' : 'warning') as 'warning' | 'exceeded',
  }));

  const isLoading = dailyUsage.isLoading || thresholds.isLoading;

  return (
    <div style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold">Tool Usage</h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          Monitor agent tool consumption and set limits
        </p>
      </div>

      {/* Alert Banners */}
      {alertBanners.length > 0 && (
        <div className="space-y-2 mb-6">
          {alertBanners.map((alert) => (
            <AlertBanner
              key={alert.id}
              id={alert.id}
              toolName={alert.toolName}
              actionType={alert.actionType}
              currentCount={alert.currentCount}
              threshold={alert.threshold}
              severity={alert.severity}
              onDismiss={(id) => dismissAlert.mutate({ id })}
              dismissing={dismissAlert.isPending}
            />
          ))}
        </div>
      )}

      {/* Tool Usage Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : toolCards.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-14 h-14 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] mb-4">
              <Activity size={24} />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Usage Data Yet</h3>
            <p className="text-sm text-[var(--muted)] max-w-md">
              Tool usage data will appear here once your agent starts using connected tools.
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {toolCards.map((tool) => {
            const barColor =
              tool.usagePercent > 95
                ? '#ef4444'
                : tool.usagePercent > 80
                  ? '#f59e0b'
                  : '#14B8A6';

            return (
              <Card key={tool.key}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="font-semibold text-sm">{tool.toolName}</h4>
                    <Badge variant="default" className="mt-1">
                      {tool.actionType}
                    </Badge>
                  </div>
                  <button
                    onClick={() =>
                      setThresholdDialog({
                        toolName: tool.toolName,
                        actionType: tool.actionType,
                        maxDaily: tool.maxDaily,
                        maxWeekly: tool.maxWeekly,
                      })
                    }
                    className="p-2 rounded-lg hover:bg-white/5 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 cursor-pointer"
                    title="Set Threshold"
                  >
                    <Settings2 size={16} />
                  </button>
                </div>

                {/* Daily Usage Bar */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[var(--muted)]">Daily usage</span>
                    <span className="font-medium">
                      {tool.dailyCount.toLocaleString()}
                      {tool.maxDaily > 0 && (
                        <span className="text-[var(--muted)]">
                          {' '}
                          / {tool.maxDaily.toLocaleString()}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--card-border)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width:
                          tool.maxDaily > 0
                            ? `${Math.min(100, tool.usagePercent)}%`
                            : tool.dailyCount > 0
                              ? '15%'
                              : '0%',
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>

                {/* Weekly Total */}
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--muted)]">Weekly limit</span>
                  <span className="font-medium">
                    {tool.maxWeekly > 0
                      ? tool.maxWeekly.toLocaleString()
                      : 'No limit set'}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Threshold Config Dialog */}
      {thresholdDialog && (
        <ThresholdConfig
          open={true}
          onClose={() => setThresholdDialog(null)}
          toolName={thresholdDialog.toolName}
          actionType={thresholdDialog.actionType}
          currentMaxDaily={thresholdDialog.maxDaily}
          currentMaxWeekly={thresholdDialog.maxWeekly}
          onSave={(values) => updateThreshold.mutate(values)}
          saving={updateThreshold.isPending}
        />
      )}
    </div>
  );
}
