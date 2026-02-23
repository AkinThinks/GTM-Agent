import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import { getToolAlternatives, createRecommendation } from '@gtm/agent-core';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('tool-usage-reporter');

/**
 * Register the tool usage reporting tool with OpenClaw.
 * The agent calls this after performing browser-based actions to track usage.
 */
export function registerToolUsageReporterTool(api: OpenClawPluginApi, tenantId: string): void {
  api.registerTool({
    name: 'gtm_report_tool_usage',
    description:
      'Report tool usage after performing actions through the browser. Call this after sending emails, LinkedIn messages, or other browser-based actions so usage can be tracked and thresholds monitored.',
    parameters: {
      type: 'object',
      properties: {
        tool_name: {
          type: 'string',
          description: 'Name of the tool used (e.g., "gmail", "linkedin", "hubspot")',
        },
        action_type: {
          type: 'string',
          description: 'Type of action performed (e.g., "email_sent", "connection_request", "message_sent")',
        },
        count: {
          type: 'number',
          minimum: 1,
          description: 'Number of actions performed (default: 1)',
        },
      },
      required: ['tool_name', 'action_type'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const toolName = params['tool_name'] as string;
      const actionType = params['action_type'] as string;
      const actionCount = (params['count'] as number) ?? 1;
      const today = new Date().toISOString().split('T')[0]!;

      try {
        const db = getDb();

        // Upsert usage record for today
        const [existing] = await db
          .select()
          .from(dbSchema.toolUsageRecords)
          .where(
            and(
              eq(dbSchema.toolUsageRecords.tenantId, tenantId),
              eq(dbSchema.toolUsageRecords.toolName, toolName),
              eq(dbSchema.toolUsageRecords.actionType, actionType),
              eq(dbSchema.toolUsageRecords.period, today),
            ),
          )
          .limit(1);

        let newCount: number;
        if (existing) {
          newCount = existing.count + actionCount;
          await db
            .update(dbSchema.toolUsageRecords)
            .set({ count: newCount, reportedAt: new Date() })
            .where(eq(dbSchema.toolUsageRecords.id, existing.id));
        } else {
          newCount = actionCount;
          await db
            .insert(dbSchema.toolUsageRecords)
            .values({
              tenantId,
              toolName,
              actionType,
              count: actionCount,
              period: today,
            });
        }

        // Check thresholds
        const [threshold] = await db
          .select()
          .from(dbSchema.toolUsageThresholds)
          .where(
            and(
              eq(dbSchema.toolUsageThresholds.tenantId, tenantId),
              eq(dbSchema.toolUsageThresholds.toolName, toolName),
              eq(dbSchema.toolUsageThresholds.actionType, actionType),
            ),
          )
          .limit(1);

        let alertMessage = '';
        if (threshold) {
          const warningThreshold = Math.floor(threshold.maxDaily * (threshold.warningPercent / 100));

          if (newCount >= threshold.maxDaily) {
            // Threshold exceeded — create alert
            await db.insert(dbSchema.toolUsageAlerts).values({
              tenantId,
              toolName,
              actionType,
              currentCount: newCount,
              threshold: threshold.maxDaily,
              alertType: 'threshold_exceeded',
              recommendedAlternatives: [],
            });

            // Get marketplace alternatives for the exceeded tool
            const alternatives = await getToolAlternatives(tenantId, toolName, toolName);
            if (alternatives.length > 0) {
              await createRecommendation(tenantId, toolName, `Usage threshold exceeded: ${newCount}/${threshold.maxDaily}`, alternatives);

              // Update the alert with recommended alternatives
              const alternativeSummary = alternatives.map((a) => a.name).join(', ');
              alertMessage = `WARNING: Daily threshold exceeded for ${toolName} ${actionType}. Current: ${newCount}, Limit: ${threshold.maxDaily}. Recommended alternatives: ${alternativeSummary}.`;
            } else {
              alertMessage = `WARNING: Daily threshold exceeded for ${toolName} ${actionType}. Current: ${newCount}, Limit: ${threshold.maxDaily}. Consider using a dedicated tool to reduce risk.`;
            }

            logger.warn({ tenantId, toolName, actionType, newCount, limit: threshold.maxDaily }, 'Tool usage threshold exceeded');
          } else if (newCount >= warningThreshold) {
            alertMessage = `Note: Approaching daily limit for ${toolName} ${actionType}. Current: ${newCount}/${threshold.maxDaily} (${Math.round((newCount / threshold.maxDaily) * 100)}%).`;
          }
        }

        const response = `Recorded ${actionCount} ${actionType} action(s) for ${toolName}. Today's total: ${newCount}.${alertMessage ? `\n\n${alertMessage}` : ''}`;

        return {
          content: [{ type: 'text' as const, text: response }],
        };
      } catch (error) {
        logger.error({ tenantId, toolName, actionType, error }, 'Failed to report tool usage');
        return {
          content: [{
            type: 'text' as const,
            text: `Usage recorded but tracking failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  logger.info('Registered gtm_report_tool_usage tool');
}
