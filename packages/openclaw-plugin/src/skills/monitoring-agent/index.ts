import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { eq, sql } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('monitoring-agent');

/**
 * Register monitoring-agent tools with OpenClaw.
 * Provides gtm_create_watch and gtm_log_alert for competitive monitoring
 * and signal tracking.
 */
export function registerMonitoringAgentTools(api: OpenClawPluginApi, tenantId: string): void {
  // ── gtm_create_watch ──────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_create_watch',
    description:
      'Create a new monitoring watch to track competitor pricing changes, news mentions, website changes, or other GTM-relevant signals. The agent will periodically check these watches and log alerts when changes are detected.',
    parameters: {
      type: 'object',
      properties: {
        watchType: {
          type: 'string',
          description:
            'Type of watch to create (e.g., "competitor_pricing", "news_mention", "website_change")',
        },
        targetUrl: {
          type: 'string',
          description: 'URL to monitor (optional)',
        },
        targetDescription: {
          type: 'string',
          description: 'Human-readable description of what is being monitored',
        },
        checkFrequency: {
          type: 'string',
          description: 'How often to check (default: "daily")',
        },
      },
      required: ['watchType', 'targetDescription'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const watchType = params['watchType'] as string;
      const targetUrl = (params['targetUrl'] as string) ?? null;
      const targetDescription = params['targetDescription'] as string;
      const checkFrequency = (params['checkFrequency'] as string) ?? 'daily';

      try {
        const db = getDb();

        const [watch] = await db
          .insert(dbSchema.monitoringWatches)
          .values({
            tenantId,
            watchType,
            targetUrl,
            targetDescription,
            checkFrequency,
            status: 'active',
          })
          .returning({ id: dbSchema.monitoringWatches.id });

        logger.info(
          { tenantId, watchId: watch!.id, watchType },
          'Created monitoring watch',
        );

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ watchId: watch!.id, status: 'active' }),
            },
          ],
        };
      } catch (error) {
        logger.error({ tenantId, watchType, error }, 'Failed to create monitoring watch');
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: `Failed to create watch: ${error instanceof Error ? error.message : 'Unknown error'}`,
              }),
            },
          ],
        };
      }
    },
  });

  // ── gtm_log_alert ─────────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_log_alert',
    description:
      'Log a monitoring alert when a watch detects a change. Stores the alert evidence and increments the alert count on the parent watch.',
    parameters: {
      type: 'object',
      properties: {
        watchId: {
          type: 'string',
          description: 'UUID of the monitoring watch that triggered this alert',
        },
        alertText: {
          type: 'string',
          description: 'Description of the detected change or signal',
        },
        evidenceUrl: {
          type: 'string',
          description: 'URL where the evidence can be viewed (optional)',
        },
        evidenceScreenshot: {
          type: 'string',
          description: 'URL or base64 of a screenshot capturing the evidence (optional)',
        },
        severity: {
          type: 'string',
          description: 'Alert severity level (default: "info")',
          enum: ['info', 'low', 'medium', 'high', 'critical'],
        },
      },
      required: ['watchId', 'alertText'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const watchId = params['watchId'] as string;
      const alertText = params['alertText'] as string;
      const evidenceUrl = (params['evidenceUrl'] as string) ?? null;
      const evidenceScreenshot = (params['evidenceScreenshot'] as string) ?? null;
      const severity = (params['severity'] as string) ?? 'info';

      try {
        const db = getDb();

        // Insert the alert
        const [alert] = await db
          .insert(dbSchema.monitoringAlerts)
          .values({
            tenantId,
            watchId,
            alertText,
            evidenceUrl,
            evidenceScreenshot,
            severity,
          })
          .returning({ id: dbSchema.monitoringAlerts.id });

        // Increment alertsCount on the parent watch
        await db
          .update(dbSchema.monitoringWatches)
          .set({
            alertsCount: sql`${dbSchema.monitoringWatches.alertsCount} + 1`,
            lastCheckedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(dbSchema.monitoringWatches.id, watchId));

        logger.info(
          { tenantId, alertId: alert!.id, watchId, severity },
          'Logged monitoring alert',
        );

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ alertId: alert!.id, severity }),
            },
          ],
        };
      } catch (error) {
        logger.error({ tenantId, watchId, error }, 'Failed to log monitoring alert');
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: `Failed to log alert: ${error instanceof Error ? error.message : 'Unknown error'}`,
              }),
            },
          ],
        };
      }
    },
  });

  logger.info('Registered monitoring-agent tools (gtm_create_watch, gtm_log_alert)');
}
