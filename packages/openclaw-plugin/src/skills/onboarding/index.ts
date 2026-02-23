import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { eq } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('onboarding-skill');

/**
 * Register the onboarding completion tool with OpenClaw.
 * Called by the agent after conducting the onboarding conversation.
 */
export function registerOnboardingTool(api: OpenClawPluginApi, tenantId: string): void {
  api.registerTool({
    name: 'gtm_onboarding_complete',
    description:
      'Complete the onboarding process by saving the user\'s workflow profile. Call this after gathering all onboarding information from the conversation.',
    parameters: {
      type: 'object',
      properties: {
        prospectingMethods: {
          type: 'array',
          items: { type: 'string' },
          description: 'How the user finds prospects',
        },
        outreachStyle: {
          type: 'object',
          description: 'Outreach channels, tone, cadence, templates',
        },
        inboundHandling: {
          type: 'object',
          description: 'How they handle inbound leads',
        },
        pipelineTracking: {
          type: 'object',
          description: 'Pipeline tool and stages',
        },
        contentHabits: {
          type: 'object',
          description: 'Content creation frequency, platforms, style',
        },
        meetingScheduling: {
          type: 'object',
          description: 'Meeting scheduling tool and preferences',
        },
        communicationPreferences: {
          type: 'object',
          description: 'Preferred channels, notification frequency, briefing time',
        },
        voiceProfile: {
          type: 'object',
          description: 'Tone, formality, greeting style learned from conversation',
        },
        keyMetrics: {
          type: 'array',
          items: { type: 'string' },
          description: 'Key metrics the user cares about',
        },
        autonomyLevel: {
          type: 'string',
          enum: ['supervised', 'semi_autonomous', 'autonomous'],
          description: 'How much the agent should do independently',
        },
      },
      required: ['prospectingMethods', 'outreachStyle', 'autonomyLevel'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      try {
        const db = getDb();

        // Build dashboard config based on profile
        const contentHabits = params['contentHabits'] as Record<string, unknown> | undefined;
        const inboundHandling = params['inboundHandling'] as Record<string, unknown> | undefined;
        const pipelineTracking = params['pipelineTracking'] as Record<string, unknown> | undefined;

        const dashboardConfig = {
          showContentCard: contentHabits?.frequency !== 'never' && !!contentHabits?.frequency,
          showInboundCard: !!inboundHandling?.autoRespond || inboundHandling?.responseTime !== undefined,
          showPipelineCard: !!pipelineTracking?.tool,
          showLinkedInCard: Array.isArray(params['prospectingMethods']) &&
            (params['prospectingMethods'] as string[]).some((m) => m.toLowerCase().includes('linkedin')),
          showEmailCard: true,
          showCalendarCard: !!(params['meetingScheduling'] as Record<string, unknown> | undefined)?.tool,
          priorityMetrics: (params['keyMetrics'] as string[]) ?? [],
        };

        // Upsert workflow profile
        const existing = await db
          .select({ id: dbSchema.workflowProfiles.id })
          .from(dbSchema.workflowProfiles)
          .where(eq(dbSchema.workflowProfiles.tenantId, tenantId))
          .limit(1);

        if (existing.length > 0) {
          await db
            .update(dbSchema.workflowProfiles)
            .set({
              prospectingMethods: params['prospectingMethods'],
              outreachStyle: params['outreachStyle'],
              inboundHandling: params['inboundHandling'] ?? {},
              pipelineTracking: params['pipelineTracking'] ?? {},
              contentHabits: params['contentHabits'] ?? {},
              meetingScheduling: params['meetingScheduling'] ?? {},
              communicationPrefs: params['communicationPreferences'] ?? {},
              voiceProfile: params['voiceProfile'] ?? {},
              keyMetrics: params['keyMetrics'] ?? [],
              autonomyLevel: (params['autonomyLevel'] as string) ?? 'supervised',
              dashboardConfig,
              updatedAt: new Date(),
            })
            .where(eq(dbSchema.workflowProfiles.tenantId, tenantId));
        } else {
          await db
            .insert(dbSchema.workflowProfiles)
            .values({
              tenantId,
              prospectingMethods: params['prospectingMethods'],
              outreachStyle: params['outreachStyle'],
              inboundHandling: params['inboundHandling'] ?? {},
              pipelineTracking: params['pipelineTracking'] ?? {},
              contentHabits: params['contentHabits'] ?? {},
              meetingScheduling: params['meetingScheduling'] ?? {},
              communicationPrefs: params['communicationPreferences'] ?? {},
              voiceProfile: params['voiceProfile'] ?? {},
              keyMetrics: params['keyMetrics'] ?? [],
              autonomyLevel: (params['autonomyLevel'] as string) ?? 'supervised',
              dashboardConfig,
            });
        }

        // Mark onboarding complete
        await db
          .update(dbSchema.onboardingState)
          .set({ completedAt: new Date(), updatedAt: new Date() })
          .where(eq(dbSchema.onboardingState.tenantId, tenantId));

        logger.info({ tenantId }, 'Onboarding completed via agent conversation');

        return {
          content: [{
            type: 'text' as const,
            text: 'Workflow profile saved successfully. The user\'s dashboard has been auto-configured based on their preferences.',
          }],
        };
      } catch (error) {
        logger.error({ tenantId, error }, 'Failed to save onboarding profile');
        return {
          content: [{
            type: 'text' as const,
            text: `Failed to save workflow profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  logger.info('Registered gtm_onboarding_complete tool');
}
