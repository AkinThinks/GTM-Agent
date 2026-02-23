import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { createLogger } from '@gtm/shared';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('activity-logger');

/**
 * Register the activity logging tool with OpenClaw.
 * The agent calls this to record any GTM activity (emails sent, calls made,
 * content published, etc.) in the unified activity log.
 */
export function registerActivityLoggerTool(api: OpenClawPluginApi, tenantId: string): void {
  api.registerTool({
    name: 'gtm_log_activity',
    description:
      'Log a GTM activity such as an email sent, call made, content published, or any other sales/marketing action. This creates a permanent record in the activity log for reporting and audit.',
    parameters: {
      type: 'object',
      properties: {
        activity_type: {
          type: 'string',
          description: 'Type of activity (e.g., "email_sent", "call_made", "content_published", "linkedin_message", "meeting_scheduled")',
        },
        description: {
          type: 'string',
          description: 'Human-readable description of the activity',
        },
        channel: {
          type: 'string',
          description: 'Channel through which the activity occurred (e.g., "email", "linkedin", "phone", "slack")',
        },
        related_task_id: {
          type: 'string',
          description: 'UUID of the related task, if any',
        },
        related_contact_id: {
          type: 'string',
          description: 'UUID of the related contact, if any',
        },
        related_campaign_id: {
          type: 'string',
          description: 'UUID of the related campaign, if any',
        },
        metadata: {
          type: 'object',
          description: 'Additional structured data about the activity (e.g., email subject, message length, recipient count)',
        },
      },
      required: ['activity_type', 'description'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const activityType = params['activity_type'] as string;
      const description = params['description'] as string;
      const channel = (params['channel'] as string) ?? null;
      const relatedTaskId = (params['related_task_id'] as string) ?? null;
      const relatedContactId = (params['related_contact_id'] as string) ?? null;
      const relatedCampaignId = (params['related_campaign_id'] as string) ?? null;
      const metadata = (params['metadata'] as Record<string, unknown>) ?? null;

      try {
        const db = getDb();

        const [entry] = await db
          .insert(dbSchema.activityLog)
          .values({
            tenantId,
            activityType,
            description,
            channel,
            relatedTaskId,
            relatedContactId,
            relatedCampaignId,
            metadata,
          })
          .returning();

        logger.info({ tenantId, activityType, activityId: entry.id }, 'Activity logged');

        const response = JSON.stringify({ logged: true, activityId: entry.id });
        return {
          content: [{ type: 'text' as const, text: response }],
        };
      } catch (error) {
        logger.error({ tenantId, activityType, error }, 'Failed to log activity');
        return {
          content: [{
            type: 'text' as const,
            text: `Failed to log activity: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  logger.info('Registered gtm_log_activity tool');
}
