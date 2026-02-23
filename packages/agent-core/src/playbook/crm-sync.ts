/**
 * CRM Auto-Sync
 *
 * Post-run hook that automatically pushes agent results to the user's CRM.
 * Supports HubSpot and Salesforce. Runs after every agent/playbook execution.
 */
import { createLogger } from '@gtm/shared';
import { getToolRouter } from '../graph/nodes/executor.js';
import type { PlaybookExecution } from './types.js';

const logger = createLogger('crm-sync');

export interface CrmSyncConfig {
  enabled: boolean;
  provider: 'hubspot' | 'salesforce';
  syncContacts: boolean;
  syncActivities: boolean;
  syncSignals: boolean;
  createIfMissing: boolean;
}

export interface CrmSyncResult {
  contactsCreated: number;
  contactsUpdated: number;
  activitiesLogged: number;
  signalsPushed: number;
  errors: string[];
}

const DEFAULT_CONFIG: CrmSyncConfig = {
  enabled: false,
  provider: 'hubspot',
  syncContacts: true,
  syncActivities: true,
  syncSignals: true,
  createIfMissing: true,
};

// Per-tenant config store (in production, this comes from DB)
const tenantConfigs = new Map<string, CrmSyncConfig>();

/**
 * Set CRM sync configuration for a tenant.
 */
export function setCrmSyncConfig(tenantId: string, config: Partial<CrmSyncConfig>): void {
  const existing = tenantConfigs.get(tenantId) ?? { ...DEFAULT_CONFIG };
  tenantConfigs.set(tenantId, { ...existing, ...config });
}

/**
 * Get CRM sync configuration for a tenant.
 */
export function getCrmSyncConfig(tenantId: string): CrmSyncConfig {
  return tenantConfigs.get(tenantId) ?? { ...DEFAULT_CONFIG };
}

/**
 * Auto-sync agent run results to CRM.
 * Call this after any agent run or playbook execution completes.
 */
export async function syncRunResultsToCrm(
  tenantId: string,
  execution: PlaybookExecution,
): Promise<CrmSyncResult> {
  const config = getCrmSyncConfig(tenantId);
  const result: CrmSyncResult = {
    contactsCreated: 0,
    contactsUpdated: 0,
    activitiesLogged: 0,
    signalsPushed: 0,
    errors: [],
  };

  if (!config.enabled) {
    return result;
  }

  const router = getToolRouter();

  logger.info({
    tenantId,
    executionId: execution.id,
    provider: config.provider,
  }, 'Starting CRM sync');

  // Extract contacts from step results
  if (config.syncContacts) {
    const contacts = extractContacts(execution);
    for (const contact of contacts) {
      try {
        const existing = await router.route({
          toolId: config.provider,
          capabilityId: 'search_contacts',
          input: { email: contact.email },
          tenantId,
        });

        if (existing && Array.isArray(existing) && existing.length > 0) {
          // Update existing contact
          await router.route({
            toolId: config.provider,
            capabilityId: 'update_contact',
            input: { id: existing[0].id, ...contact },
            tenantId,
          });
          result.contactsUpdated++;
        } else if (config.createIfMissing) {
          // Create new contact
          await router.route({
            toolId: config.provider,
            capabilityId: 'create_contact',
            input: contact,
            tenantId,
          });
          result.contactsCreated++;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.errors.push(`Contact sync failed for ${contact.email}: ${msg}`);
        logger.warn({ contact: contact.email, error: msg }, 'Contact sync failed');
      }
    }
  }

  // Log activities (agent actions as CRM notes/activities)
  if (config.syncActivities) {
    try {
      const activityNote = buildActivityNote(execution);
      await router.route({
        toolId: config.provider,
        capabilityId: 'create_task',
        input: {
          title: `Sales Parrot: ${execution.playbookId}`,
          body: activityNote,
          type: 'agent_activity',
        },
        tenantId,
      });
      result.activitiesLogged++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.errors.push(`Activity log failed: ${msg}`);
    }
  }

  // Push buying signals as CRM tasks/notes
  if (config.syncSignals) {
    const signals = extractSignals(execution);
    for (const signal of signals) {
      try {
        await router.route({
          toolId: config.provider,
          capabilityId: 'create_task',
          input: {
            title: `Buying Signal: ${signal.type} at ${signal.company}`,
            body: signal.detail,
            priority: signal.heat === 'hot' ? 'high' : 'normal',
            type: 'buying_signal',
          },
          tenantId,
        });
        result.signalsPushed++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.errors.push(`Signal push failed: ${msg}`);
      }
    }
  }

  logger.info({
    tenantId,
    executionId: execution.id,
    ...result,
  }, 'CRM sync completed');

  return result;
}

// ─── Helpers ──────────────────────────────────────────────────

interface ExtractedContact {
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  title?: string;
  phone?: string;
  source: string;
  [key: string]: unknown;
}

function extractContacts(execution: PlaybookExecution): ExtractedContact[] {
  const contacts: ExtractedContact[] = [];

  for (const stepResult of execution.stepResults) {
    if (stepResult.status !== 'completed' || !stepResult.output) continue;

    const output = stepResult.output as Record<string, unknown>;

    // Look for contacts in common output shapes
    if (Array.isArray(output)) {
      for (const item of output) {
        if (item && typeof item === 'object' && 'email' in item) {
          contacts.push({ ...item, source: `playbook:${execution.playbookId}:${stepResult.stepId}` } as ExtractedContact);
        }
      }
    } else if (output.contacts && Array.isArray(output.contacts)) {
      for (const item of output.contacts) {
        if (item && typeof item === 'object' && 'email' in item) {
          contacts.push({ ...item, source: `playbook:${execution.playbookId}:${stepResult.stepId}` } as ExtractedContact);
        }
      }
    } else if (output.results && Array.isArray(output.results)) {
      for (const item of output.results) {
        if (item && typeof item === 'object' && 'email' in item) {
          contacts.push({ ...item, source: `playbook:${execution.playbookId}:${stepResult.stepId}` } as ExtractedContact);
        }
      }
    }
  }

  return contacts;
}

interface ExtractedSignal {
  type: string;
  company: string;
  detail: string;
  heat: 'hot' | 'warm' | 'info';
}

function extractSignals(execution: PlaybookExecution): ExtractedSignal[] {
  const signals: ExtractedSignal[] = [];

  for (const stepResult of execution.stepResults) {
    if (stepResult.status !== 'completed' || !stepResult.output) continue;

    const output = stepResult.output as Record<string, unknown>;

    if (output.signals && Array.isArray(output.signals)) {
      for (const signal of output.signals) {
        if (signal && typeof signal === 'object' && 'type' in signal && 'company' in signal) {
          signals.push(signal as ExtractedSignal);
        }
      }
    }
  }

  return signals;
}

function buildActivityNote(execution: PlaybookExecution): string {
  const lines: string[] = [
    `Playbook: ${execution.playbookId}`,
    `Status: ${execution.status}`,
    `Started: ${execution.startedAt.toISOString()}`,
    execution.completedAt ? `Completed: ${execution.completedAt.toISOString()}` : '',
    '',
    'Steps:',
  ];

  for (const step of execution.stepResults) {
    lines.push(`  - ${step.stepId}: ${step.status}${step.error ? ` (${step.error})` : ''}`);
  }

  return lines.filter(Boolean).join('\n');
}
