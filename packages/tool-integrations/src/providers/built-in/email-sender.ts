import { z } from 'zod';
import { createLogger } from '@gtm/shared';
import type { ToolProvider, ToolProviderConfig, ToolCapability, ToolAction, ToolResult, HealthCheckResult } from '../../types.js';

const logger = createLogger('email-sender');

const sendEmailSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1),
  body: z.string().min(1),
  bodyHtml: z.string().optional(),
  replyTo: z.string().email().optional(),
  cc: z.array(z.string().email()).default([]),
  bcc: z.array(z.string().email()).default([]),
});

const sendBatchSchema = z.object({
  emails: z.array(sendEmailSchema).min(1).max(100),
});

export class EmailSenderProvider implements ToolProvider {
  id = 'email-sender' as const;
  name = 'Email Sender';
  category = 'email' as const;
  supportedModes = ['built-in' as const];

  private apiKey: string = '';
  private fromEmail: string = '';
  private fromName: string = '';
  private tenantId: string = '';
  private baseUrl = 'https://api.sendgrid.com/v3';

  async initialize(config: ToolProviderConfig): Promise<void> {
    this.apiKey = config.credentials['apiKey'] ?? '';
    this.fromEmail = config.credentials['fromEmail'] ?? '';
    this.fromName = config.credentials['fromName'] ?? 'GTM Agent';
    this.tenantId = config.tenantId;
    if (!this.apiKey) {
      throw new Error('SendGrid API key is required');
    }
    if (!this.fromEmail) {
      throw new Error('Sender email (fromEmail) is required');
    }
  }

  getCapabilities(): ToolCapability[] {
    return [
      {
        id: 'send_email',
        name: 'Send Email',
        description: 'Send a single email via SendGrid. Supports plain text and HTML body, CC, BCC, and reply-to.',
        inputSchema: sendEmailSchema,
        outputSchema: z.object({ messageId: z.string(), status: z.string() }),
        costTier: 'low',
        approvalRequirement: 'required',
        rateLimit: { maxPerMinute: 30, maxPerHour: 500 },
      },
      {
        id: 'send_batch',
        name: 'Send Batch Emails',
        description: 'Send multiple emails in a batch (up to 100). Each email can have unique content.',
        inputSchema: sendBatchSchema,
        outputSchema: z.object({ sent: z.number(), failed: z.number(), errors: z.array(z.string()) }),
        costTier: 'medium',
        approvalRequirement: 'required',
        rateLimit: { maxPerMinute: 10, maxPerHour: 100 },
      },
    ];
  }

  async execute(action: ToolAction): Promise<ToolResult> {
    const startTime = Date.now();
    try {
      let data: unknown;

      switch (action.capabilityId) {
        case 'send_email':
          data = await this.sendEmail(action.input);
          break;
        case 'send_batch':
          data = await this.sendBatch(action.input);
          break;
        default:
          throw new Error(`Unknown capability: ${action.capabilityId}`);
      }

      return {
        success: true,
        data,
        mode: 'built-in',
        durationMs: Date.now() - startTime,
      };
    } catch (error) {
      logger.error({ error, action: action.capabilityId }, 'Email action failed');
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : String(error),
        mode: 'built-in',
        durationMs: Date.now() - startTime,
      };
    }
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    try {
      const response = await fetch(`${this.baseUrl}/user/profile`, {
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
      });
      return {
        healthy: response.ok,
        latencyMs: Date.now() - startTime,
      };
    } catch {
      return {
        healthy: false,
        latencyMs: Date.now() - startTime,
        message: 'Failed to connect to SendGrid API',
      };
    }
  }

  private async sendEmail(input: Record<string, unknown>) {
    const parsed = sendEmailSchema.parse(input);

    const personalizations: Record<string, unknown> = {
      to: [{ email: parsed.to }],
    };
    if (parsed.cc.length > 0) {
      personalizations['cc'] = parsed.cc.map((email) => ({ email }));
    }
    if (parsed.bcc.length > 0) {
      personalizations['bcc'] = parsed.bcc.map((email) => ({ email }));
    }

    const content: Array<{ type: string; value: string }> = [
      { type: 'text/plain', value: parsed.body },
    ];
    if (parsed.bodyHtml) {
      content.push({ type: 'text/html', value: parsed.bodyHtml });
    }

    const payload: Record<string, unknown> = {
      personalizations: [personalizations],
      from: { email: this.fromEmail, name: this.fromName },
      subject: parsed.subject,
      content,
    };

    if (parsed.replyTo) {
      payload['reply_to'] = { email: parsed.replyTo };
    }

    const response = await fetch(`${this.baseUrl}/mail/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`SendGrid error ${response.status}: ${errorBody}`);
    }

    const messageId = response.headers.get('X-Message-Id') ?? 'unknown';
    logger.info({ to: parsed.to, subject: parsed.subject, messageId }, 'Email sent');

    return { messageId, status: 'sent' };
  }

  private async sendBatch(input: Record<string, unknown>) {
    const parsed = sendBatchSchema.parse(input);

    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const email of parsed.emails) {
      try {
        await this.sendEmail(email);
        sent++;
      } catch (error) {
        failed++;
        errors.push(`${email.to}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return { sent, failed, errors };
  }
}
