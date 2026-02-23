import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TenantResolver } from '../tenant-resolver.js';

describe('TenantResolver', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env['HUBSPOT_API_KEY'] = 'hs-test-key';
    process.env['APOLLO_API_KEY'] = 'ap-test-key';
    process.env['SENDGRID_API_KEY'] = 'sg-test-key';
    process.env['SENDGRID_FROM_EMAIL'] = 'test@example.com';
    process.env['SENDGRID_FROM_NAME'] = 'Test Agent';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('resolves an agentId to tenantId with credentials', async () => {
    const resolver = new TenantResolver();
    const result = await resolver.resolve('tenant-abc');

    expect(result).not.toBeNull();
    expect(result!.tenantId).toBe('tenant-abc');
    expect(result!.integrations['hubspot']).toEqual({ apiKey: 'hs-test-key' });
    expect(result!.integrations['apollo']).toEqual({ apiKey: 'ap-test-key' });
    expect(result!.integrations['email-sender']).toEqual({
      apiKey: 'sg-test-key',
      fromEmail: 'test@example.com',
      fromName: 'Test Agent',
    });
  });

  it('caches resolved credentials', async () => {
    const resolver = new TenantResolver();
    const first = await resolver.resolve('tenant-1');
    const second = await resolver.resolve('tenant-1');

    expect(first).toBe(second); // Same reference = from cache
  });

  it('returns only configured integrations', async () => {
    delete process.env['APOLLO_API_KEY'];
    delete process.env['SENDGRID_API_KEY'];

    const resolver = new TenantResolver();
    const result = await resolver.resolve('tenant-2');

    expect(result).not.toBeNull();
    expect(Object.keys(result!.integrations)).toEqual(['hubspot']);
  });

  it('clears the cache', async () => {
    const resolver = new TenantResolver();
    const first = await resolver.resolve('tenant-1');
    resolver.clearCache();

    // After clearing, modify env to verify it re-reads
    delete process.env['HUBSPOT_API_KEY'];
    const second = await resolver.resolve('tenant-1');

    expect(first!.integrations).toHaveProperty('hubspot');
    expect(second!.integrations).not.toHaveProperty('hubspot');
  });
});
