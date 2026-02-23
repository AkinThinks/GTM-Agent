import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq, and } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import type { ApprovalRequest, ApprovalResponse } from './approval-handler.js';

const logger = createLogger('approval-store');

/**
 * DB persistence layer for approval requests.
 *
 * Bridges between the OpenClaw plugin's ApprovalHandler (in-memory) and
 * the web UI's approval queue (stored in the `approvals` table).
 *
 * Flow:
 * 1. Agent requests approval → ApprovalStore.create() writes to DB with status 'pending'
 * 2. Web UI shows pending approvals → user approves/denies
 * 3. Agent polls via ApprovalStore.check() or watches for status changes
 */
export class ApprovalStore {
  private tenantId: string;

  constructor(tenantId: string) {
    this.tenantId = tenantId;
  }

  /**
   * Write a pending approval to the database.
   */
  async create(request: ApprovalRequest): Promise<string> {
    const db = getDb();

    // Map ApprovalRequest to an approval type
    const type = this.inferApprovalType(request);

    const [approval] = await db
      .insert(schema.approvals)
      .values({
        tenantId: this.tenantId,
        runId: request.runId,
        stepId: request.stepId,
        type,
        status: 'pending',
        payload: {
          toolId: request.toolId,
          capabilityId: request.capabilityId,
          input: request.input,
          summary: `${request.toolId} → ${request.capabilityId}`,
        },
        reasoning: request.reason,
        urgency: 'medium',
      })
      .returning();

    logger.info(
      { approvalId: approval.id, runId: request.runId, type },
      'Approval request persisted to DB',
    );

    return approval.id;
  }

  /**
   * Check the status of a pending approval.
   * Returns the ApprovalResponse if the user has responded, or null if still pending.
   */
  async check(approvalId: string): Promise<ApprovalResponse | null> {
    const db = getDb();

    const [approval] = await db
      .select()
      .from(schema.approvals)
      .where(
        and(
          eq(schema.approvals.id, approvalId),
          eq(schema.approvals.tenantId, this.tenantId),
        ),
      )
      .limit(1);

    if (!approval) {
      logger.warn({ approvalId }, 'Approval not found');
      return null;
    }

    if (approval.status === 'pending') {
      return null; // Still waiting
    }

    return {
      approved: approval.status === 'approved',
      respondedBy: approval.respondedBy ?? 'web_ui',
      respondedAt: approval.respondedAt ?? new Date(),
      comment: approval.comment ?? undefined,
    };
  }

  /**
   * Poll for an approval response, checking at intervals until resolved or timed out.
   */
  async waitForResponse(approvalId: string, timeoutMs: number = 5 * 60 * 1000): Promise<ApprovalResponse> {
    const pollInterval = 2000;
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      const response = await this.check(approvalId);
      if (response) return response;

      // Wait before polling again
      await new Promise((resolve) => setTimeout(resolve, pollInterval));
    }

    // Timeout — auto-deny
    logger.warn({ approvalId, timeoutMs }, 'Approval timed out');

    const db = getDb();
    await db
      .update(schema.approvals)
      .set({
        status: 'expired',
        respondedBy: 'system',
        respondedAt: new Date(),
        comment: 'Approval request timed out',
        updatedAt: new Date(),
      })
      .where(eq(schema.approvals.id, approvalId));

    return {
      approved: false,
      respondedBy: 'system',
      respondedAt: new Date(),
      comment: 'Approval request timed out',
    };
  }

  /**
   * Infer the approval type from the tool/capability being used.
   */
  private inferApprovalType(request: ApprovalRequest): string {
    const toolLower = request.toolId.toLowerCase();
    const capLower = request.capabilityId.toLowerCase();

    if (toolLower.includes('email') || capLower.includes('send')) return 'email_send';
    if (toolLower.includes('contact') || capLower.includes('create_contact')) return 'contact_add';
    if (toolLower.includes('campaign') || capLower.includes('launch')) return 'campaign_launch';
    if (toolLower.includes('linkedin')) return 'linkedin_message';
    if (toolLower.includes('crm') || capLower.includes('update')) return 'crm_update';
    if (toolLower.includes('content') || capLower.includes('publish')) return 'content_publish';

    return 'email_send'; // Default
  }
}
