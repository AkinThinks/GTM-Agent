import { createLogger } from '@gtm/shared';
import { ToolRegistry, ToolRouter, HubSpotProvider, ApolloProvider, EmailSenderProvider } from '@gtm/tool-integrations';

const logger = createLogger('temporal-campaign-activity');

export interface SendCampaignEmailInput {
  tenantId: string;
  contactEmail: string;
  contactName: string;
  subject: string;
  body: string;
  credentials: Record<string, string>;
}

export interface EnrichContactInput {
  tenantId: string;
  email: string;
  credentials: Record<string, string>;
}

export interface SearchContactsInput {
  tenantId: string;
  query: string;
  limit: number;
  credentials: Record<string, string>;
}

/**
 * Activity: Send a single campaign email.
 */
export async function sendCampaignEmail(input: SendCampaignEmailInput): Promise<{ success: boolean; messageId?: string }> {
  logger.info({ tenantId: input.tenantId, to: input.contactEmail }, 'Sending campaign email');

  const registry = new ToolRegistry();
  const emailSender = new EmailSenderProvider();
  registry.register(emailSender);
  await emailSender.initialize({ tenantId: input.tenantId, credentials: input.credentials });

  const result = await emailSender.execute({
    toolId: 'email-sender',
    capabilityId: 'send_email',
    input: {
      to: input.contactEmail,
      subject: input.subject,
      body: input.body,
    },
    tenantId: input.tenantId,
  });

  return { success: result.success, messageId: (result.data as { messageId?: string })?.messageId };
}

/**
 * Activity: Enrich a contact via Apollo.
 */
export async function enrichContact(input: EnrichContactInput): Promise<{ success: boolean; data: unknown }> {
  logger.info({ tenantId: input.tenantId, email: input.email }, 'Enriching contact');

  const apollo = new ApolloProvider();
  await apollo.initialize({ tenantId: input.tenantId, credentials: input.credentials });

  const result = await apollo.execute({
    toolId: 'apollo',
    capabilityId: 'enrich_person',
    input: { email: input.email },
    tenantId: input.tenantId,
  });

  return { success: result.success, data: result.data };
}

/**
 * Activity: Search for contacts via HubSpot.
 */
export async function searchContacts(input: SearchContactsInput): Promise<{ success: boolean; contacts: unknown[] }> {
  logger.info({ tenantId: input.tenantId, query: input.query }, 'Searching contacts');

  const hubspot = new HubSpotProvider();
  await hubspot.initialize({ tenantId: input.tenantId, credentials: input.credentials });

  const result = await hubspot.execute({
    toolId: 'hubspot',
    capabilityId: 'search_contacts',
    input: { query: input.query, limit: input.limit },
    tenantId: input.tenantId,
  });

  return {
    success: result.success,
    contacts: result.success ? (result.data as { results: unknown[] }).results ?? [] : [],
  };
}
