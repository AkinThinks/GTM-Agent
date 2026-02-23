/**
 * Webhook Processor
 *
 * Handles inbound webhooks (external tools → Sales Parrot Agent)
 * and outbound webhooks (agent events → external tools).
 *
 * Inbound: Validates signatures, matches to endpoints, executes actions
 * Outbound: Formats events, signs payloads, delivers with retry
 */
import { createHmac, timingSafeEqual } from 'crypto';
import { createLogger } from '@gtm/shared';

const logger = createLogger('webhook-processor');

/* ─── Inbound Webhook Processing ─── */

export interface InboundWebhookRequest {
  tenantId: string;
  endpointSlug: string;
  headers: Record<string, string>;
  body: unknown;
  rawBody: string; // For signature verification
}

export interface WebhookEndpointConfig {
  id: string;
  secret: string;
  source: string | null;
  eventFilters: string[] | null;
  isActive: boolean;
  actions: Array<{
    type: 'trigger_agent' | 'run_playbook' | 'update_contact' | 'forward_webhook' | 'custom_script';
    config: Record<string, unknown>;
  }> | null;
}

export interface InboundWebhookResult {
  accepted: boolean;
  eventType: string | null;
  signatureValid: boolean | null;
  actionsTriggered: number;
  errors: string[];
}

/**
 * Process an inbound webhook.
 */
export async function processInboundWebhook(
  request: InboundWebhookRequest,
  endpoint: WebhookEndpointConfig,
  actionExecutor: (action: { type: string; config: Record<string, unknown> }, tenantId: string, body: unknown) => Promise<void>,
): Promise<InboundWebhookResult> {
  const result: InboundWebhookResult = {
    accepted: false,
    eventType: null,
    signatureValid: null,
    actionsTriggered: 0,
    errors: [],
  };

  // Check active
  if (!endpoint.isActive) {
    result.errors.push('Endpoint is disabled');
    return result;
  }

  // Verify signature
  result.signatureValid = verifyWebhookSignature(request, endpoint.secret, endpoint.source);
  if (result.signatureValid === false) {
    result.errors.push('Invalid webhook signature');
    return result;
  }

  // Extract event type from body or headers
  result.eventType = extractEventType(request.body, request.headers, endpoint.source);

  // Check event filters
  if (endpoint.eventFilters && endpoint.eventFilters.length > 0 && result.eventType) {
    if (!endpoint.eventFilters.includes(result.eventType)) {
      result.accepted = true; // Accepted but skipped
      logger.info({ eventType: result.eventType, filters: endpoint.eventFilters }, 'Webhook event filtered out');
      return result;
    }
  }

  result.accepted = true;

  // Execute actions
  if (endpoint.actions) {
    for (const action of endpoint.actions) {
      try {
        await actionExecutor(action, request.tenantId, request.body);
        result.actionsTriggered++;
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        result.errors.push(`Action ${action.type} failed: ${msg}`);
        logger.error({ action: action.type, error: msg }, 'Webhook action failed');
      }
    }
  }

  return result;
}

/**
 * Verify webhook signature based on source platform conventions.
 */
function verifyWebhookSignature(request: InboundWebhookRequest, secret: string, source: string | null): boolean | null {
  // Standard HMAC-SHA256 verification
  const signatureHeader =
    request.headers['x-webhook-signature'] ??
    request.headers['x-hub-signature-256'] ?? // GitHub, HubSpot
    request.headers['x-signature'] ??
    request.headers['stripe-signature']; // Stripe uses different format

  if (!signatureHeader) {
    return null; // No signature to verify
  }

  if (source === 'stripe') {
    return verifyStripeSignature(request.rawBody, signatureHeader, secret);
  }

  // Standard HMAC-SHA256
  const expected = createHmac('sha256', secret).update(request.rawBody).digest('hex');
  const signatureValue = signatureHeader.replace('sha256=', '');

  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signatureValue));
  } catch {
    return false;
  }
}

function verifyStripeSignature(rawBody: string, header: string, secret: string): boolean {
  const parts = header.split(',').reduce<Record<string, string>>((acc, part) => {
    const [key, value] = part.split('=', 2);
    acc[key] = value;
    return acc;
  }, {});

  const timestamp = parts['t'];
  const signature = parts['v1'];

  if (!timestamp || !signature) return false;

  const payload = `${timestamp}.${rawBody}`;
  const expected = createHmac('sha256', secret).update(payload).digest('hex');

  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

/**
 * Extract event type from webhook payload based on common patterns.
 */
function extractEventType(body: unknown, headers: Record<string, string>, source: string | null): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;

  // Header-based event types
  const headerEvent = headers['x-event-type'] ?? headers['x-github-event'] ?? headers['x-shopify-topic'];
  if (headerEvent) return headerEvent;

  // Body-based patterns (common across platforms)
  if (typeof b['type'] === 'string') return b['type']; // Stripe, many others
  if (typeof b['event'] === 'string') return b['event'];
  if (typeof b['event_type'] === 'string') return b['event_type'];
  if (typeof b['action'] === 'string') return b['action']; // GitHub
  if (typeof b['subscriptionType'] === 'string') return b['subscriptionType']; // HubSpot

  return null;
}

/* ─── Outbound Webhook Delivery ─── */

export interface OutboundWebhookConfig {
  targetUrl: string;
  secret: string | null;
  headers: Record<string, string> | null;
}

export interface OutboundDeliveryResult {
  success: boolean;
  status: number;
  durationMs: number;
  error?: string;
}

/**
 * Deliver an outbound webhook.
 */
export async function deliverOutboundWebhook(
  config: OutboundWebhookConfig,
  eventType: string,
  payload: unknown,
): Promise<OutboundDeliveryResult> {
  const start = Date.now();
  const body = JSON.stringify({
    event: eventType,
    timestamp: new Date().toISOString(),
    data: payload,
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'SalesParrotAgent-Webhook/1.0',
    'X-Event-Type': eventType,
    ...config.headers,
  };

  // Sign the payload
  if (config.secret) {
    const signature = createHmac('sha256', config.secret).update(body).digest('hex');
    headers['X-Webhook-Signature'] = `sha256=${signature}`;
  }

  try {
    const response = await fetch(config.targetUrl, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(30_000),
    });

    const durationMs = Date.now() - start;

    if (!response.ok) {
      return { success: false, status: response.status, durationMs, error: `HTTP ${response.status}` };
    }

    logger.info({ targetUrl: config.targetUrl, eventType, status: response.status, durationMs }, 'Outbound webhook delivered');
    return { success: true, status: response.status, durationMs };
  } catch (error) {
    const durationMs = Date.now() - start;
    const message = error instanceof Error ? error.message : String(error);
    logger.error({ targetUrl: config.targetUrl, error: message }, 'Outbound webhook delivery failed');
    return { success: false, status: 0, durationMs, error: message };
  }
}

/**
 * Generate a cryptographically random webhook signing secret.
 */
export function generateWebhookSecret(): string {
  const { randomBytes } = require('crypto') as typeof import('crypto');
  return `whsec_${randomBytes(32).toString('hex')}`;
}

/**
 * Build the full webhook URL for an endpoint.
 */
export function buildWebhookUrl(baseUrl: string, tenantId: string, slug: string): string {
  return `${baseUrl}/api/webhooks/${tenantId}/${slug}`;
}
