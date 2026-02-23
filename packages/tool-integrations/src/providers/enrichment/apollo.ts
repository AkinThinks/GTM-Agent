import { z } from 'zod';
import { createLogger } from '@gtm/shared';
import type { ToolProvider, ToolProviderConfig, ToolCapability, ToolAction, ToolResult, HealthCheckResult } from '../../types.js';

const logger = createLogger('apollo-provider');

const personSearchSchema = z.object({
  personTitles: z.array(z.string()).optional(),
  personLocations: z.array(z.string()).optional(),
  organizationDomains: z.array(z.string()).optional(),
  organizationLocations: z.array(z.string()).optional(),
  organizationNumEmployeesRanges: z.array(z.string()).optional(),
  organizationIndustries: z.array(z.string()).optional(),
  qKeywords: z.string().optional(),
  page: z.number().min(1).default(1),
  perPage: z.number().min(1).max(100).default(25),
});

const enrichPersonSchema = z.object({
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  domain: z.string().optional(),
  linkedinUrl: z.string().optional(),
});

const enrichCompanySchema = z.object({
  domain: z.string().optional(),
  name: z.string().optional(),
});

export class ApolloProvider implements ToolProvider {
  id = 'apollo' as const;
  name = 'Apollo.io';
  category = 'enrichment' as const;
  supportedModes = ['api' as const];

  private apiKey: string = '';
  private baseUrl = 'https://api.apollo.io/v1';
  private tenantId: string = '';

  async initialize(config: ToolProviderConfig): Promise<void> {
    this.apiKey = config.credentials['apiKey'] ?? '';
    this.tenantId = config.tenantId;
    if (!this.apiKey) {
      throw new Error('Apollo API key is required');
    }
  }

  getCapabilities(): ToolCapability[] {
    return [
      {
        id: 'search_people',
        name: 'Search People',
        description: 'Search for people/prospects by title, location, company, industry, keywords. Returns professional profiles with contact info.',
        inputSchema: personSearchSchema,
        outputSchema: z.object({ people: z.array(z.record(z.unknown())), pagination: z.record(z.unknown()) }),
        costTier: 'medium',
        approvalRequirement: 'none',
        rateLimit: { maxPerMinute: 50, maxPerHour: 500 },
      },
      {
        id: 'enrich_person',
        name: 'Enrich Person',
        description: 'Enrich a person with detailed professional data including email, phone, company info, social profiles',
        inputSchema: enrichPersonSchema,
        outputSchema: z.object({ person: z.record(z.unknown()) }),
        costTier: 'medium',
        approvalRequirement: 'none',
        rateLimit: { maxPerMinute: 50, maxPerHour: 500 },
      },
      {
        id: 'enrich_company',
        name: 'Enrich Company',
        description: 'Enrich a company/organization with firmographic data, tech stack, funding info',
        inputSchema: enrichCompanySchema,
        outputSchema: z.object({ organization: z.record(z.unknown()) }),
        costTier: 'medium',
        approvalRequirement: 'none',
        rateLimit: { maxPerMinute: 50, maxPerHour: 500 },
      },
      {
        id: 'get_email',
        name: 'Find Email',
        description: 'Find verified email address for a person given their name and company domain',
        inputSchema: z.object({
          firstName: z.string(),
          lastName: z.string(),
          domain: z.string(),
        }),
        outputSchema: z.object({ email: z.string().nullable(), confidence: z.string() }),
        costTier: 'medium',
        approvalRequirement: 'none',
        rateLimit: { maxPerMinute: 50, maxPerHour: 500 },
      },
    ];
  }

  async execute(action: ToolAction): Promise<ToolResult> {
    const startTime = Date.now();
    try {
      let data: unknown;

      switch (action.capabilityId) {
        case 'search_people':
          data = await this.searchPeople(action.input);
          break;
        case 'enrich_person':
          data = await this.enrichPerson(action.input);
          break;
        case 'enrich_company':
          data = await this.enrichCompany(action.input);
          break;
        case 'get_email':
          data = await this.getEmail(action.input);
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
      logger.error({ error, action: action.capabilityId }, 'Apollo action failed');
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
      const response = await this.request('POST', '/mixed_people/search', {
        page: 1,
        per_page: 1,
      });
      return {
        healthy: response.ok,
        latencyMs: Date.now() - startTime,
      };
    } catch {
      return {
        healthy: false,
        latencyMs: Date.now() - startTime,
        message: 'Failed to connect to Apollo API',
      };
    }
  }

  private async request(method: string, path: string, body?: unknown): Promise<Response> {
    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': this.apiKey,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Apollo API error ${response.status}: ${errorBody}`);
    }

    return response;
  }

  private async searchPeople(input: Record<string, unknown>) {
    const parsed = personSearchSchema.parse(input);
    const body: Record<string, unknown> = {
      page: parsed.page,
      per_page: parsed.perPage,
    };

    if (parsed.personTitles?.length) body['person_titles'] = parsed.personTitles;
    if (parsed.personLocations?.length) body['person_locations'] = parsed.personLocations;
    if (parsed.organizationDomains?.length) body['q_organization_domains'] = parsed.organizationDomains.join('\n');
    if (parsed.organizationLocations?.length) body['organization_locations'] = parsed.organizationLocations;
    if (parsed.organizationNumEmployeesRanges?.length) body['organization_num_employees_ranges'] = parsed.organizationNumEmployeesRanges;
    if (parsed.organizationIndustries?.length) body['organization_industry_tag_ids'] = parsed.organizationIndustries;
    if (parsed.qKeywords) body['q_keywords'] = parsed.qKeywords;

    const response = await this.request('POST', '/mixed_people/search', body);
    return response.json();
  }

  private async enrichPerson(input: Record<string, unknown>) {
    const parsed = enrichPersonSchema.parse(input);
    const body: Record<string, unknown> = {};

    if (parsed.email) body['email'] = parsed.email;
    if (parsed.firstName) body['first_name'] = parsed.firstName;
    if (parsed.lastName) body['last_name'] = parsed.lastName;
    if (parsed.domain) body['domain'] = parsed.domain;
    if (parsed.linkedinUrl) body['linkedin_url'] = parsed.linkedinUrl;

    const response = await this.request('POST', '/people/match', body);
    return response.json();
  }

  private async enrichCompany(input: Record<string, unknown>) {
    const parsed = enrichCompanySchema.parse(input);
    const body: Record<string, unknown> = {};

    if (parsed.domain) body['domain'] = parsed.domain;
    if (parsed.name) body['name'] = parsed.name;

    const response = await this.request('POST', '/organizations/enrich', body);
    return response.json();
  }

  private async getEmail(input: Record<string, unknown>) {
    const parsed = z.object({
      firstName: z.string(),
      lastName: z.string(),
      domain: z.string(),
    }).parse(input);

    const response = await this.request('POST', '/people/match', {
      first_name: parsed.firstName,
      last_name: parsed.lastName,
      domain: parsed.domain,
      reveal_personal_emails: false,
    });

    const data = await response.json() as { person?: { email?: string; email_status?: string } };
    return {
      email: data.person?.email ?? null,
      confidence: data.person?.email_status ?? 'unknown',
    };
  }
}
