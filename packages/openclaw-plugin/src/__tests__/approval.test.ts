import { describe, it, expect, vi } from 'vitest';
import { ApprovalHandler } from '../approval-handler.js';
import type { ApprovalRequest, OpenClawMessagingApi } from '../approval-handler.js';

function createMockMessaging(reply = 'approve'): OpenClawMessagingApi {
  return {
    sendMessage: vi.fn().mockResolvedValue(undefined),
    waitForResponse: vi.fn().mockResolvedValue(reply),
  };
}

const sampleRequest: ApprovalRequest = {
  runId: 'run-123',
  stepId: 'step-1',
  toolId: 'email-sender',
  capabilityId: 'send_email',
  input: {
    to: 'test@example.com',
    subject: 'Hello from GTM Agent',
    body: 'This is a test email',
  },
  reason: 'Email sending requires human approval',
};

describe('ApprovalHandler', () => {
  describe('formatApprovalMessage', () => {
    it('formats a readable approval message', () => {
      const handler = new ApprovalHandler();
      const message = handler.formatApprovalMessage(sampleRequest);

      expect(message).toContain('Approval Required');
      expect(message).toContain('email-sender');
      expect(message).toContain('send_email');
      expect(message).toContain('test@example.com');
      expect(message).toContain('approve');
      expect(message).toContain('deny');
    });

    it('truncates long parameter values', () => {
      const handler = new ApprovalHandler();
      const longRequest: ApprovalRequest = {
        ...sampleRequest,
        input: { body: 'x'.repeat(200) },
      };
      const message = handler.formatApprovalMessage(longRequest);

      expect(message).toContain('...');
    });
  });

  describe('parseResponse', () => {
    it('recognizes "approve" as approved', () => {
      const handler = new ApprovalHandler();
      const response = handler.parseResponse('approve', 'user-1');

      expect(response.approved).toBe(true);
      expect(response.respondedBy).toBe('user-1');
    });

    it('recognizes "yes" as approved', () => {
      const handler = new ApprovalHandler();
      expect(handler.parseResponse('yes', 'user-1').approved).toBe(true);
      expect(handler.parseResponse('y', 'user-1').approved).toBe(true);
    });

    it('recognizes "deny" as denied', () => {
      const handler = new ApprovalHandler();
      expect(handler.parseResponse('deny', 'user-1').approved).toBe(false);
      expect(handler.parseResponse('no', 'user-1').approved).toBe(false);
    });

    it('extracts comments after the decision', () => {
      const handler = new ApprovalHandler();
      const response = handler.parseResponse('approve looks good to me', 'user-1');

      expect(response.approved).toBe(true);
      expect(response.comment).toBe('looks good to me');
    });
  });

  describe('requestApproval', () => {
    it('sends a message and waits for response', async () => {
      const handler = new ApprovalHandler();
      const messaging = createMockMessaging('approve');

      const response = await handler.requestApproval(messaging, 'agent-1', sampleRequest);

      expect(messaging.sendMessage).toHaveBeenCalledOnce();
      expect(messaging.waitForResponse).toHaveBeenCalledOnce();
      expect(response.approved).toBe(true);
    });

    it('denies on timeout', async () => {
      const handler = new ApprovalHandler(100);
      const messaging: OpenClawMessagingApi = {
        sendMessage: vi.fn().mockResolvedValue(undefined),
        waitForResponse: vi.fn().mockRejectedValue(new Error('timeout')),
      };

      const response = await handler.requestApproval(messaging, 'agent-1', sampleRequest);

      expect(response.approved).toBe(false);
      expect(response.comment).toContain('timed out');
    });

    it('cleans up pending approvals after completion', async () => {
      const handler = new ApprovalHandler();
      const messaging = createMockMessaging('approve');

      expect(handler.hasPending('run-123')).toBe(false);
      await handler.requestApproval(messaging, 'agent-1', sampleRequest);
      expect(handler.hasPending('run-123')).toBe(false);
    });
  });
});
