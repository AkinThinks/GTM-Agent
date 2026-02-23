import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('compute-tracker');

/**
 * Register compute session tracking tools with OpenClaw.
 * Manages desktop/browser session lifecycle and daily usage aggregation.
 */
export function registerComputeTrackerTools(api: OpenClawPluginApi, tenantId: string): void {
  // Tool 1: Start a compute session
  api.registerTool({
    name: 'gtm_start_compute_session',
    description:
      'Start a new compute session for billing tracking. ' +
      'Call this when starting a desktop or browser session. ' +
      'Returns whether the session is allowed based on daily limits.',
    parameters: {
      type: 'object' as const,
      properties: {
        sessionType: {
          type: 'string',
          enum: ['desktop', 'browser'],
          description: 'Type of compute session',
        },
        openclawSessionId: {
          type: 'string',
          description: 'The OpenClaw session identifier',
        },
      },
      required: ['sessionType', 'openclawSessionId'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const sessionType = (params['sessionType'] as string) ?? 'desktop';
      const openclawSessionId = params['openclawSessionId'] as string;

      if (!openclawSessionId) {
        return { content: [{ type: 'text', text: JSON.stringify({ allowed: false, error: 'Missing openclawSessionId' }) }] };
      }

      const db = getDb();
      const today = new Date().toISOString().split('T')[0]!;

      // Check daily usage
      const [usage] = await db
        .select()
        .from(schema.dailyComputeUsage)
        .where(
          and(
            eq(schema.dailyComputeUsage.tenantId, tenantId),
            eq(schema.dailyComputeUsage.date, today),
          ),
        )
        .limit(1);

      const totalMinutes = usage?.totalMinutes ?? 0;
      const limitMinutes = usage?.limitMinutes ?? 30; // Free tier default

      if (totalMinutes >= limitMinutes) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              allowed: false,
              reason: 'Daily compute limit reached',
              totalMinutes,
              limitMinutes,
              minutesRemaining: 0,
            }),
          }],
        };
      }

      // Check concurrent session count
      const activeSessions = await db
        .select({ id: schema.computeSessions.id })
        .from(schema.computeSessions)
        .where(
          and(
            eq(schema.computeSessions.tenantId, tenantId),
            eq(schema.computeSessions.status, 'active'),
          ),
        );

      // Create session
      const [session] = await db
        .insert(schema.computeSessions)
        .values({
          tenantId,
          sessionType,
          openclawSessionId,
          status: 'active',
        })
        .returning({ id: schema.computeSessions.id });

      logger.info({ tenantId, sessionId: session.id, sessionType }, 'Compute session started');

      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            allowed: true,
            sessionId: session.id,
            minutesRemaining: limitMinutes - totalMinutes,
            activeSessions: activeSessions.length + 1,
          }),
        }],
      };
    },
  });

  // Tool 2: End a compute session
  api.registerTool({
    name: 'gtm_end_compute_session',
    description:
      'End a compute session and record usage. ' +
      'Call this when a desktop or browser session ends.',
    parameters: {
      type: 'object' as const,
      properties: {
        sessionId: {
          type: 'string',
          description: 'The session ID returned from gtm_start_compute_session',
        },
      },
      required: ['sessionId'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const sessionId = params['sessionId'] as string;

      if (!sessionId) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: 'Missing sessionId' }) }] };
      }

      const db = getDb();

      // Get session
      const [session] = await db
        .select()
        .from(schema.computeSessions)
        .where(
          and(
            eq(schema.computeSessions.id, sessionId),
            eq(schema.computeSessions.tenantId, tenantId),
          ),
        )
        .limit(1);

      if (!session) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: 'Session not found' }) }] };
      }

      // Calculate active minutes
      const now = new Date();
      const activeMinutes = Math.max(1, Math.round((now.getTime() - session.startedAt.getTime()) / 60000));

      // Update session
      await db
        .update(schema.computeSessions)
        .set({
          endedAt: now,
          activeMinutes,
          status: 'completed',
        })
        .where(eq(schema.computeSessions.id, sessionId));

      // Aggregate daily usage
      const today = now.toISOString().split('T')[0]!;
      const [existing] = await db
        .select()
        .from(schema.dailyComputeUsage)
        .where(
          and(
            eq(schema.dailyComputeUsage.tenantId, tenantId),
            eq(schema.dailyComputeUsage.date, today),
          ),
        )
        .limit(1);

      if (existing) {
        await db
          .update(schema.dailyComputeUsage)
          .set({
            totalMinutes: sql`${schema.dailyComputeUsage.totalMinutes} + ${activeMinutes}`,
            sessionsCount: sql`${schema.dailyComputeUsage.sessionsCount} + 1`,
          })
          .where(eq(schema.dailyComputeUsage.id, existing.id));
      } else {
        await db
          .insert(schema.dailyComputeUsage)
          .values({
            tenantId,
            date: today,
            totalMinutes: activeMinutes,
            limitMinutes: 30, // Default free tier, should be resolved from plan
            sessionsCount: 1,
            peakConcurrent: 1,
            overageMinutes: 0,
          });
      }

      logger.info({ tenantId, sessionId, activeMinutes }, 'Compute session ended');

      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            sessionId,
            activeMinutes,
            status: 'completed',
          }),
        }],
      };
    },
  });
}
