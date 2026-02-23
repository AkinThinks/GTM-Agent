import { createLogger } from '@gtm/shared';

const logger = createLogger('tenant-resolver');

export interface TenantCredentials {
  tenantId: string;
  integrations: Record<string, Record<string, string>>;
}

/**
 * Maps an OpenClaw agentId to a GTM tenantId and loads per-tenant credentials.
 *
 * In a full deployment each OpenClaw agent maps 1:1 to a GTM tenant.
 * The agentId IS the tenantId (UUID). Credentials are loaded from the
 * integrations table in the database.
 */
export class TenantResolver {
  private cache = new Map<string, TenantCredentials>();

  /**
   * Resolve an OpenClaw agentId to tenant credentials.
   * Returns null if the agent has no matching tenant.
   */
  async resolve(agentId: string): Promise<TenantCredentials | null> {
    const cached = this.cache.get(agentId);
    if (cached) {
      return cached;
    }

    // agentId maps directly to tenantId
    const tenantId = agentId;

    try {
      // In production this loads from packages/db — for now we build the
      // credentials from environment variables (same as the CLI harness).
      const integrations: Record<string, Record<string, string>> = {};

      if (process.env['HUBSPOT_API_KEY']) {
        integrations['hubspot'] = { apiKey: process.env['HUBSPOT_API_KEY'] };
      }
      if (process.env['APOLLO_API_KEY']) {
        integrations['apollo'] = { apiKey: process.env['APOLLO_API_KEY'] };
      }
      if (process.env['SENDGRID_API_KEY']) {
        integrations['email-sender'] = {
          apiKey: process.env['SENDGRID_API_KEY'],
          fromEmail: process.env['SENDGRID_FROM_EMAIL'] ?? 'agent@example.com',
          fromName: process.env['SENDGRID_FROM_NAME'] ?? 'GTM Agent',
        };
      }

      const creds: TenantCredentials = { tenantId, integrations };
      this.cache.set(agentId, creds);

      logger.info({ agentId, tenantId, providerCount: Object.keys(integrations).length }, 'Resolved tenant');
      return creds;
    } catch (error) {
      logger.error({ agentId, error }, 'Failed to resolve tenant');
      return null;
    }
  }

  /** Clear the credential cache (e.g. after credential rotation). */
  clearCache(): void {
    this.cache.clear();
  }
}
