import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { HubSpotProvider } from '../providers/crm/hubspot.js';

const handlers = [
  http.post('https://api.hubapi.com/crm/v3/objects/contacts/search', () => {
    return HttpResponse.json({
      total: 1,
      results: [
        {
          id: '101',
          properties: {
            email: 'john@acme.com',
            firstname: 'John',
            lastname: 'Doe',
            company: 'Acme Corp',
          },
        },
      ],
    });
  }),

  http.post('https://api.hubapi.com/crm/v3/objects/contacts', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>;
    return HttpResponse.json({
      id: '201',
      properties: body['properties'] ?? {},
    });
  }),

  http.get('https://api.hubapi.com/crm/v3/objects/contacts/:id', ({ params }) => {
    return HttpResponse.json({
      id: params['id'],
      properties: {
        email: 'john@acme.com',
        firstname: 'John',
        lastname: 'Doe',
      },
    });
  }),

  http.post('https://api.hubapi.com/crm/v3/objects/deals', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>;
    return HttpResponse.json({
      id: '301',
      properties: body['properties'] ?? {},
    });
  }),

  http.post('https://api.hubapi.com/crm/v3/objects/deals/search', () => {
    return HttpResponse.json({
      total: 0,
      results: [],
    });
  }),

  http.get('https://api.hubapi.com/crm/v3/pipelines/deals', () => {
    return HttpResponse.json({
      results: [
        { id: 'default', label: 'Sales Pipeline', stages: [] },
      ],
    });
  }),
];

const server = setupServer(...handlers);

describe('HubSpotProvider', () => {
  let provider: HubSpotProvider;

  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  beforeAll(async () => {
    provider = new HubSpotProvider();
    await provider.initialize({
      tenantId: 'test-tenant',
      credentials: { apiKey: 'test-api-key' },
    });
  });

  it('has correct metadata', () => {
    expect(provider.id).toBe('hubspot');
    expect(provider.category).toBe('crm');
    expect(provider.supportedModes).toContain('api');
  });

  it('lists capabilities', () => {
    const caps = provider.getCapabilities();
    expect(caps.length).toBeGreaterThan(0);
    const capIds = caps.map((c) => c.id);
    expect(capIds).toContain('search_contacts');
    expect(capIds).toContain('create_contact');
    expect(capIds).toContain('create_deal');
  });

  it('searches contacts', async () => {
    const result = await provider.execute({
      toolId: 'hubspot',
      capabilityId: 'search_contacts',
      input: { query: 'Acme' },
      tenantId: 'test-tenant',
    });

    expect(result.success).toBe(true);
    const data = result.data as { total: number; results: unknown[] };
    expect(data.total).toBe(1);
    expect(data.results).toHaveLength(1);
  });

  it('creates a contact', async () => {
    const result = await provider.execute({
      toolId: 'hubspot',
      capabilityId: 'create_contact',
      input: {
        email: 'jane@acme.com',
        firstName: 'Jane',
        lastName: 'Smith',
        company: 'Acme Corp',
      },
      tenantId: 'test-tenant',
    });

    expect(result.success).toBe(true);
    const data = result.data as { id: string };
    expect(data.id).toBe('201');
  });

  it('gets a contact by ID', async () => {
    const result = await provider.execute({
      toolId: 'hubspot',
      capabilityId: 'get_contact',
      input: { contactId: '101' },
      tenantId: 'test-tenant',
    });

    expect(result.success).toBe(true);
    const data = result.data as { id: string };
    expect(data.id).toBe('101');
  });

  it('creates a deal', async () => {
    const result = await provider.execute({
      toolId: 'hubspot',
      capabilityId: 'create_deal',
      input: {
        dealName: 'Acme Corp — Enterprise',
        amount: 50000,
        stage: 'qualifiedtobuy',
      },
      tenantId: 'test-tenant',
    });

    expect(result.success).toBe(true);
    const data = result.data as { id: string };
    expect(data.id).toBe('301');
  });

  it('gets pipelines', async () => {
    const result = await provider.execute({
      toolId: 'hubspot',
      capabilityId: 'get_pipelines',
      input: {},
      tenantId: 'test-tenant',
    });

    expect(result.success).toBe(true);
    const data = result.data as { results: unknown[] };
    expect(data.results).toHaveLength(1);
  });
});
