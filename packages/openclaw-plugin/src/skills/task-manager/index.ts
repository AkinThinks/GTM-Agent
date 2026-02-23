import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { eq, and } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('task-manager');

/**
 * Register task management tools with OpenClaw.
 * Provides gtm_create_task and gtm_update_task for the agent to manage
 * its own work queue, track progress, and report results.
 */
export function registerTaskManagerTools(api: OpenClawPluginApi, tenantId: string): void {
  // ── gtm_create_task ─────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_create_task',
    description:
      'Create a new GTM task in the work queue. Use this when starting a new piece of work such as research, outreach, content creation, or any agent-initiated action.',
    parameters: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Short title for the task',
        },
        description: {
          type: 'string',
          description: 'Detailed description of what needs to be done',
        },
        type: {
          type: 'string',
          description: 'Task type (e.g., "research", "outreach", "content", "analysis", "other")',
        },
        priority: {
          type: 'string',
          enum: ['low', 'normal', 'high', 'urgent'],
          description: 'Task priority (default: "normal")',
        },
        source: {
          type: 'string',
          description: 'Who or what initiated this task (default: "agent_initiative")',
        },
        related_contact_id: {
          type: 'string',
          description: 'UUID of the related contact, if any',
        },
        related_campaign_id: {
          type: 'string',
          description: 'UUID of the related campaign, if any',
        },
        requires_approval: {
          type: 'boolean',
          description: 'Whether this task requires human approval before execution (default: false)',
        },
        estimated_duration_minutes: {
          type: 'number',
          description: 'Estimated duration in minutes',
        },
      },
      required: ['title'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const title = params['title'] as string;
      const description = (params['description'] as string) ?? '';
      const type = (params['type'] as string) ?? 'other';
      const priority = (params['priority'] as string) ?? 'normal';
      const source = (params['source'] as string) ?? 'agent_initiative';
      const relatedContactId = (params['related_contact_id'] as string) ?? null;
      const relatedCampaignId = (params['related_campaign_id'] as string) ?? null;
      const requiresApproval = (params['requires_approval'] as boolean) ?? false;
      const estimatedDurationMinutes = (params['estimated_duration_minutes'] as number) ?? null;

      try {
        const db = getDb();

        const [task] = await db
          .insert(dbSchema.tasks)
          .values({
            tenantId,
            title,
            description,
            type,
            status: 'queued',
            priority,
            source,
            relatedContactId,
            relatedCampaignId,
            requiresApproval,
            estimatedDurationMinutes,
          })
          .returning();

        logger.info({ tenantId, taskId: task.id, title }, 'Task created');

        const response = JSON.stringify({ taskId: task.id, status: 'queued' });
        return {
          content: [{ type: 'text' as const, text: response }],
        };
      } catch (error) {
        logger.error({ tenantId, title, error }, 'Failed to create task');
        return {
          content: [{
            type: 'text' as const,
            text: `Failed to create task: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  // ── gtm_update_task ─────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_update_task',
    description:
      'Update an existing task with new status, results, or progress. Optionally add a progress update entry for the task timeline.',
    parameters: {
      type: 'object',
      properties: {
        task_id: {
          type: 'string',
          description: 'UUID of the task to update',
        },
        status: {
          type: 'string',
          enum: ['queued', 'in_progress', 'blocked', 'completed', 'cancelled'],
          description: 'New status for the task',
        },
        result: {
          type: 'object',
          description: 'Structured result data (JSON object)',
        },
        result_summary: {
          type: 'string',
          description: 'Human-readable summary of the result',
        },
        progress_pct: {
          type: 'number',
          minimum: 0,
          maximum: 100,
          description: 'Progress percentage (0-100)',
        },
        update_text: {
          type: 'string',
          description: 'Progress update text to add to the task timeline',
        },
      },
      required: ['task_id'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const taskId = params['task_id'] as string;
      const status = params['status'] as string | undefined;
      const result = params['result'] as Record<string, unknown> | undefined;
      const resultSummary = params['result_summary'] as string | undefined;
      const progressPct = params['progress_pct'] as number | undefined;
      const updateText = params['update_text'] as string | undefined;

      try {
        const db = getDb();

        // Build the update set dynamically
        const updates: Record<string, unknown> = {
          updatedAt: new Date(),
        };

        if (status !== undefined) {
          updates.status = status;
          if (status === 'in_progress' && !updates.startedAt) {
            updates.startedAt = new Date();
          }
          if (status === 'completed' || status === 'cancelled') {
            updates.completedAt = new Date();
          }
        }
        if (result !== undefined) updates.result = result;
        if (resultSummary !== undefined) updates.resultSummary = resultSummary;

        const [updated] = await db
          .update(dbSchema.tasks)
          .set(updates)
          .where(and(
            eq(dbSchema.tasks.id, taskId),
            eq(dbSchema.tasks.tenantId, tenantId),
          ))
          .returning();

        if (!updated) {
          return {
            content: [{
              type: 'text' as const,
              text: `Task ${taskId} not found or does not belong to this tenant.`,
            }],
          };
        }

        // If updateText is provided, also insert a task update entry
        if (updateText) {
          await db
            .insert(dbSchema.taskUpdates)
            .values({
              taskId,
              tenantId,
              updateText,
              progressPct: progressPct ?? 0,
            });
        }

        logger.info({ tenantId, taskId, status }, 'Task updated');

        const response = JSON.stringify({ updated: true, taskId });
        return {
          content: [{ type: 'text' as const, text: response }],
        };
      } catch (error) {
        logger.error({ tenantId, taskId, error }, 'Failed to update task');
        return {
          content: [{
            type: 'text' as const,
            text: `Failed to update task: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  logger.info('Registered gtm_create_task and gtm_update_task tools');
}
