import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { EmailSenderProvider } from '../providers/built-in/email-sender.js';

const sentEmails: Array<Record<string, unknown>> = [];

const handlers = [
  http.post('https://api.sendgrid.com/v3/mail/send', async ({ request }) => {
    const body = await request.json();
    sentEmails.push(body as Record<string, unknown>);
    return new HttpResponse(null, {
      status: 202,
      headers: { 'X-Message-Id': 'msg-test-123' },
    });
  }),

  http.get('https://api.sendgrid.com/v3/user/profile', () => {
    return HttpResponse.json({ username: 'test' });
  }),
];

const server = setupServer(...handlers);

describe('EmailSenderProvider', () => {
  let provider: EmailSenderProvider;

  beforeAll(() => server.listen());
  afterEach(() => {
    server.resetHandlers();
    sentEmails.length = 0;
  });
  afterAll(() => server.close());

  beforeAll(async () => {
    provider = new EmailSenderProvider();
    await provider.initialize({
      tenantId: 'test-tenant',
      credentials: {
        apiKey: 'SG.test-key',
        fromEmail: 'agent@test.com',
        fromName: 'Test Agent',
      },
    });
  });

  it('has correct metadata', () => {
    expect(provider.id).toBe('email-sender');
    expect(provider.category).toBe('email');
    expect(provider.supportedModes).toContain('built-in');
  });

  it('send_email requires approval', () => {
    const caps = provider.getCapabilities();
    const sendCap = caps.find((c) => c.id === 'send_email');
    expect(sendCap?.approvalRequirement).toBe('required');
  });

  it('sends an email', async () => {
    const result = await provider.execute({
      toolId: 'email-sender',
      capabilityId: 'send_email',
      input: {
        to: 'john@acme.com',
        subject: 'Hello from GTM Agent',
        body: 'This is a test email',
      },
      tenantId: 'test-tenant',
    });

    expect(result.success).toBe(true);
    expect(result.mode).toBe('built-in');
    const data = result.data as { messageId: string; status: string };
    expect(data.status).toBe('sent');
    expect(sentEmails).toHaveLength(1);
  });

  it('sends batch emails', async () => {
    const result = await provider.execute({
      toolId: 'email-sender',
      capabilityId: 'send_batch',
      input: {
        emails: [
          { to: 'a@test.com', subject: 'Email 1', body: 'Body 1' },
          { to: 'b@test.com', subject: 'Email 2', body: 'Body 2' },
        ],
      },
      tenantId: 'test-tenant',
    });

    expect(result.success).toBe(true);
    const data = result.data as { sent: number; failed: number };
    expect(data.sent).toBe(2);
    expect(data.failed).toBe(0);
  });

  it('health check succeeds', async () => {
    const health = await provider.healthCheck();
    expect(health.healthy).toBe(true);
  });
});
