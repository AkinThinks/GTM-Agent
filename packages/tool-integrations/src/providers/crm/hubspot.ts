import { z } from 'zod';
import { createLogger } from '@gtm/shared';
import type { ToolProvider, ToolProviderConfig, ToolCapability, ToolAction, ToolResult, HealthCheckResult } from '../../types.js';

const logger = createLogger('hubspot-provider');

const contactSchema = z.object({
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  company: z.string().optional(),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  lifecycleStage: z.string().optional(),
});

const searchSchema = z.object({
  query: z.string().optional(),
  filters: z.array(z.object({
    propertyName: z.string(),
    operator: z.string(),
    value: z.string(),
  })).optional(),
  limit: z.number().min(1).max(100).default(10),
  after: z.string().optional(),
});

const dealSchema = z.object({
  dealName: z.string(),
  pipeline: z.string().optional(),
  stage: z.string().optional(),
  amount: z.number().optional(),
  closeDate: z.string().optional(),
  associatedContactIds: z.array(z.string()).optional(),
});

export class HubSpotProvider implements ToolProvider {
  id = 'hubspot' as const;
  name = 'HubSpot';
  category = 'crm' as const;
  supportedModes = ['api' as const];

  private apiKey: string = '';
  private baseUrl = 'https://api.hubapi.com';
  private tenantId: string = '';

  async initialize(config: ToolProviderConfig): Promise<void> {
    this.apiKey = config.credentials['apiKey'] ?? '';
    this.tenantId = config.tenantId;
    if (!this.apiKey) {
      throw new Error('HubSpot API key is required');
    }
  }

  getCapabilities(): ToolCapability[] {
    return [
      {
        id: 'search_contacts',
        name: 'Search Contacts',
        description: 'Search for contacts in HubSpot CRM by name, email, company, or custom filters',
        inputSchema: searchSchema,
        outputSchema: z.object({ results: z.array(z.record(z.unknown())), total: z.number() }),
        costTier: 'low',
        approvalRequirement: 'none',
        rateLimit: { maxPerMinute: 100, maxPerHour: 1000 },
      },
      {
        id: 'create_contact',
        name: 'Create Contact',
        description: 'Create a new contact in HubSpot CRM',
        inputSchema: contactSchema,
        outputSchema: z.object({ id: z.string(), properties: z.record(z.unknown()) }),
        costTier: 'low',
        approvalRequirement: 'optional',
        rateLimit: { maxPerMinute: 100, maxPerHour: 1000 },
      },
      {
        id: 'update_contact',
        name: 'Update Contact',
        description: 'Update an existing contact in HubSpot CRM',
        inputSchema: z.object({ contactId: z.string(), properties: contactSchema }),
        outputSchema: z.object({ id: z.string(), properties: z.record(z.unknown()) }),
        costTier: 'low',
        approvalRequirement: 'optional',
        rateLimit: { maxPerMinute: 100, maxPerHour: 1000 },
      },
      {
        id: 'get_contact',
        name: 'Get Contact',
        description: 'Get a contact by ID from HubSpot CRM',
        inputSchema: z.object({ contactId: z.string() }),
        outputSchema: z.object({ id: z.string(), properties: z.record(z.unknown()) }),
        costTier: 'free',
        approvalRequirement: 'none',
      },
      {
        id: 'create_deal',
        name: 'Create Deal',
        description: 'Create a new deal in HubSpot CRM',
        inputSchema: dealSchema,
        outputSchema: z.object({ id: z.string(), properties: z.record(z.unknown()) }),
        costTier: 'low',
        approvalRequirement: 'optional',
      },
      {
        id: 'search_deals',
        name: 'Search Deals',
        description: 'Search for deals in HubSpot CRM',
        inputSchema: searchSchema,
        outputSchema: z.object({ results: z.array(z.record(z.unknown())), total: z.number() }),
        costTier: 'low',
        approvalRequirement: 'none',
      },
      {
        id: 'get_pipelines',
        name: 'Get Pipelines',
        description: 'List all deal pipelines and their stages in HubSpot',
        inputSchema: z.object({}),
        outputSchema: z.object({ results: z.array(z.record(z.unknown())) }),
        costTier: 'free',
        approvalRequirement: 'none',
      },
    ];
  }

  async execute(action: ToolAction): Promise<ToolResult> {
    const startTime = Date.now();
    try {
      let data: unknown;

      switch (action.capabilityId) {
        case 'search_contacts':
          data = await this.searchContacts(action.input);
          break;
        case 'create_contact':
          data = await this.createContact(action.input);
          break;
        case 'update_contact':
          data = await this.updateContact(action.input);
          break;
        case 'get_contact':
          data = await this.getContact(action.input['contactId'] as string);
          break;
        case 'create_deal':
          data = await this.createDeal(action.input);
          break;
        case 'search_deals':
          data = await this.searchDeals(action.input);
          break;
        case 'get_pipelines':
          data = await this.getPipelines();
          break;
        default:
          throw new Error(`Unknown capability: ${action.capabilityId}`);
      }

      return {
        success: true,
        data,
        mode: 'api',
        durationMs: Date.now() - startTime,
      };
    } catch (error) {
      logger.error({ error, action: action.capabilityId }, 'HubSpot action failed');
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : String(error),
        mode: 'api',
        durationMs: Date.now() - startTime,
      };
    }
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    try {
      const response = await this.request('GET', '/crm/v3/objects/contacts?limit=1');
      return {
        healthy: response.ok,
        latencyMs: Date.now() - startTime,
      };
    } catch {
      return {
        healthy: false,
        latencyMs: Date.now() - startTime,
        message: 'Failed to connect to HubSpot API',
      };
    }
  }

  private async request(method: string, path: string, body?: unknown): Promise<Response> {
    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`HubSpot API error ${response.status}: ${errorBody}`);
    }

    return response;
  }

  private async searchContacts(input: Record<string, unknown>) {
    const parsed = searchSchema.parse(input);
    const body: Record<string, unknown> = { limit: parsed.limit };

    if (parsed.query) {
      body['query'] = parsed.query;
    }
    if (parsed.filters?.length) {
      body['filterGroups'] = [{ filters: parsed.filters }];
    }
    if (parsed.after) {
      body['after'] = parsed.after;
    }

    const response = await this.request('POST', '/crm/v3/objects/contacts/search', body);
    return response.json();
  }

  private async createContact(input: Record<string, unknown>) {
    const parsed = contactSchema.parse(input);
    const properties: Record<string, string> = {};
    if (parsed.email) properties['email'] = parsed.email;
    if (parsed.firstName) properties['firstname'] = parsed.firstName;
    if (parsed.lastName) properties['lastname'] = parsed.lastName;
    if (parsed.company) properties['company'] = parsed.company;
    if (parsed.phone) properties['phone'] = parsed.phone;
    if (parsed.jobTitle) properties['jobtitle'] = parsed.jobTitle;
    if (parsed.lifecycleStage) properties['lifecyclestage'] = parsed.lifecycleStage;

    const response = await this.request('POST', '/crm/v3/objects/contacts', { properties });
    return response.json();
  }

  private async updateContact(input: Record<string, unknown>) {
    const contactId = input['contactId'] as string;
    const properties = contactSchema.parse(input['properties']);
    const props: Record<string, string> = {};
    if (properties.email) props['email'] = properties.email;
    if (properties.firstName) props['firstname'] = properties.firstName;
    if (properties.lastName) props['lastname'] = properties.lastName;
    if (properties.company) props['company'] = properties.company;
    if (properties.phone) props['phone'] = properties.phone;
    if (properties.jobTitle) props['jobtitle'] = properties.jobTitle;

    const response = await this.request('PATCH', `/crm/v3/objects/contacts/${contactId}`, { properties: props });
    return response.json();
  }

  private async getContact(contactId: string) {
    const response = await this.request('GET', `/crm/v3/objects/contacts/${contactId}`);
    return response.json();
  }

  private async createDeal(input: Record<string, unknown>) {
    const parsed = dealSchema.parse(input);
    const properties: Record<string, string> = {
      dealname: parsed.dealName,
    };
    if (parsed.pipeline) properties['pipeline'] = parsed.pipeline;
    if (parsed.stage) properties['dealstage'] = parsed.stage;
    if (parsed.amount) properties['amount'] = String(parsed.amount);
    if (parsed.closeDate) properties['closedate'] = parsed.closeDate;

    const response = await this.request('POST', '/crm/v3/objects/deals', { properties });
    return response.json();
  }

  private async searchDeals(input: Record<string, unknown>) {
    const parsed = searchSchema.parse(input);
    const body: Record<string, unknown> = { limit: parsed.limit };
    if (parsed.query) body['query'] = parsed.query;
    if (parsed.filters?.length) body['filterGroups'] = [{ filters: parsed.filters }];

    const response = await this.request('POST', '/crm/v3/objects/deals/search', body);
    return response.json();
  }

  private async getPipelines() {
    const response = await this.request('GET', '/crm/v3/pipelines/deals');
    return response.json();
  }
}
