import { createLogger } from '@gtm/shared';
import { ApprovalStore } from './approval-store.js';

const logger = createLogger('approval-handler');

export interface ApprovalRequest {
  runId: string;
  stepId: string;
  toolId: string;
  capabilityId: string;
  input: Record<string, unknown>;
  reason: string;
}

export interface ApprovalResponse {
  approved: boolean;
  respondedBy: string;
  respondedAt: Date;
  comment?: string;
}

/**
 * Minimal OpenClaw messaging API for sending approval requests.
 */
export interface OpenClawMessagingApi {
  sendMessage(agentId: string, message: string): Promise<void>;
  waitForResponse(agentId: string, timeoutMs: number): Promise<string>;
}

/**
 * Handles human approval flows via both OpenClaw messaging channels and the web UI.
 *
 * When the LangGraph reviewer decides a step needs approval (e.g., sending
 * emails, creating deals), this handler:
 * 1. Persists the approval request to the `approvals` DB table (visible in web UI)
 * 2. Sends a notification through OpenClaw messaging (Slack, WhatsApp, etc.)
 * 3. Polls the DB for the user's response (from web UI or messaging channel)
 */
export class ApprovalHandler {
  private pendingApprovals = new Map<string, ApprovalRequest>();
  private store: ApprovalStore | null = null;
  private timeoutMs: number;

  constructor(tenantId?: string, timeoutMs = 5 * 60 * 1000) {
    this.timeoutMs = timeoutMs;
    if (tenantId) {
      this.store = new ApprovalStore(tenantId);
    }
  }

  /**
   * Build a human-readable approval message from an ApprovalRequest.
   */
  formatApprovalMessage(request: ApprovalRequest): string {
    const inputSummary = Object.entries(request.input)
      .map(([key, value]) => {
        const displayValue = typeof value === 'string' ? value : JSON.stringify(value);
        const truncated = displayValue.length > 100 ? displayValue.slice(0, 100) + '...' : displayValue;
        return `  - ${key}: ${truncated}`;
      })
      .join('\n');

    return [
      `**Approval Required**`,
      ``,
      `**Action:** ${request.toolId} → ${request.capabilityId}`,
      `**Reason:** ${request.reason}`,
      ``,
      `**Parameters:**`,
      inputSummary,
      ``,
      `Reply **approve** or **deny** (with optional comment).`,
      `Or respond via the web dashboard Approval Queue.`,
    ].join('\n');
  }

  /**
   * Parse a user's reply into an ApprovalResponse.
   */
  parseResponse(reply: string, respondedBy: string): ApprovalResponse {
    const normalized = reply.trim().toLowerCase();
    const approved = normalized.startsWith('approve') || normalized === 'yes' || normalized === 'y';
    const comment = reply.replace(/^(approve|deny|yes|no|y|n)\s*/i, '').trim() || undefined;

    return {
      approved,
      respondedBy,
      respondedAt: new Date(),
      comment,
    };
  }

  /**
   * Request approval through both DB persistence and OpenClaw messaging.
   *
   * The approval can be resolved either via the web UI (approval queue page)
   * or via the messaging channel (Slack, WhatsApp reply).
   */
  async requestApproval(
    messaging: OpenClawMessagingApi,
    agentId: string,
    request: ApprovalRequest,
  ): Promise<ApprovalResponse> {
    this.pendingApprovals.set(request.runId, request);

    logger.info(
      { runId: request.runId, toolId: request.toolId, capabilityId: request.capabilityId },
      'Requesting approval',
    );

    try {
      // 1. Persist to DB so it shows up in the web UI approval queue
      let approvalId: string | null = null;
      if (this.store) {
        approvalId = await this.store.create(request);
        logger.info({ approvalId }, 'Approval persisted to DB');
      }

      // 2. Also send notification via OpenClaw messaging channel
      const message = this.formatApprovalMessage(request);
      try {
        await messaging.sendMessage(agentId, message);
      } catch (msgError) {
        logger.warn({ error: msgError }, 'Failed to send messaging notification — relying on web UI');
      }

      // 3. Wait for response: poll DB first, fall back to messaging response
      if (approvalId && this.store) {
        // Primary path: wait for web UI response via DB polling
        const response = await this.store.waitForResponse(approvalId, this.timeoutMs);
        logger.info(
          { runId: request.runId, approved: response.approved, via: 'db' },
          'Approval response received',
        );
        return response;
      } else {
        // Fallback: wait for messaging channel response (original behavior)
        const reply = await messaging.waitForResponse(agentId, this.timeoutMs);
        const response = this.parseResponse(reply, agentId);
        logger.info(
          { runId: request.runId, approved: response.approved, via: 'messaging' },
          'Approval response received',
        );
        return response;
      }
    } catch (error) {
      logger.warn(
        { runId: request.runId, error },
        'Approval timed out or failed — denying by default',
      );

      return {
        approved: false,
        respondedBy: 'system',
        respondedAt: new Date(),
        comment: 'Approval request timed out',
      };
    } finally {
      this.pendingApprovals.delete(request.runId);
    }
  }

  /** Check if there's a pending approval for a given run. */
  hasPending(runId: string): boolean {
    return this.pendingApprovals.has(runId);
  }
}
