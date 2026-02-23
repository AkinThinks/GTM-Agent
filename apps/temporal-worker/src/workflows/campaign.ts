import { proxyActivities, sleep } from '@temporalio/workflow';
import type { RunAgentInput, RunAgentOutput, SendCampaignEmailInput, EnrichContactInput } from '../activities/index.js';

// Proxy activities with timeouts
const { runAgentActivity, sendCampaignEmail, enrichContact, searchContacts } = proxyActivities<
  typeof import('../activities/index.js')
>({
  startToCloseTimeout: '5 minutes',
  retry: {
    maximumAttempts: 3,
    initialInterval: '10 seconds',
    backoffCoefficient: 2,
  },
});

export interface CampaignStep {
  type: 'search' | 'enrich' | 'email' | 'agent' | 'wait';
  config: Record<string, unknown>;
}

export interface CampaignWorkflowInput {
  campaignId: string;
  tenantId: string;
  name: string;
  steps: CampaignStep[];
  credentials: Record<string, Record<string, string>>;
}

export interface CampaignWorkflowResult {
  campaignId: string;
  status: 'completed' | 'failed';
  stepsCompleted: number;
  totalEmails: number;
  errors: string[];
}

/**
 * Temporal workflow: Execute a multi-step campaign.
 *
 * Campaigns are sequences of steps (search, enrich, email, wait)
 * that run asynchronously and can span hours or days.
 */
export async function campaignWorkflow(input: CampaignWorkflowInput): Promise<CampaignWorkflowResult> {
  const result: CampaignWorkflowResult = {
    campaignId: input.campaignId,
    status: 'completed',
    stepsCompleted: 0,
    totalEmails: 0,
    errors: [],
  };

  let contacts: Array<{ email: string; name: string }> = [];

  for (const step of input.steps) {
    try {
      switch (step.type) {
        case 'search': {
          const searchResult = await searchContacts({
            tenantId: input.tenantId,
            query: (step.config['query'] as string) ?? '',
            limit: (step.config['limit'] as number) ?? 50,
            credentials: input.credentials['hubspot'] ?? {},
          });
          contacts = (searchResult.contacts as Array<{ email: string; name: string }>) ?? [];
          break;
        }

        case 'enrich': {
          for (const contact of contacts) {
            if (contact.email) {
              await enrichContact({
                tenantId: input.tenantId,
                email: contact.email,
                credentials: input.credentials['apollo'] ?? {},
              });
            }
          }
          break;
        }

        case 'email': {
          const subject = (step.config['subject'] as string) ?? 'Hello';
          const bodyTemplate = (step.config['body'] as string) ?? 'Hi {{name}},';

          for (const contact of contacts) {
            if (contact.email) {
              const body = bodyTemplate.replace(/\{\{name\}\}/g, contact.name ?? 'there');
              await sendCampaignEmail({
                tenantId: input.tenantId,
                contactEmail: contact.email,
                contactName: contact.name,
                subject,
                body,
                credentials: input.credentials['email-sender'] ?? {},
              });
              result.totalEmails++;
            }
          }
          break;
        }

        case 'agent': {
          const agentResult = await runAgentActivity({
            request: (step.config['request'] as string) ?? '',
            tenantId: input.tenantId,
            credentials: input.credentials,
          });
          if (agentResult.error) {
            result.errors.push(`Agent step error: ${agentResult.error}`);
          }
          break;
        }

        case 'wait': {
          const durationMs = (step.config['durationMs'] as number) ?? 60_000;
          await sleep(durationMs);
          break;
        }
      }

      result.stepsCompleted++;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      result.errors.push(`Step ${result.stepsCompleted + 1} (${step.type}): ${msg}`);
      result.status = 'failed';
      break;
    }
  }

  return result;
}

/**
 * Temporal workflow: Run a single agent task asynchronously.
 */
export async function agentTaskWorkflow(input: RunAgentInput): Promise<RunAgentOutput> {
  return runAgentActivity(input);
}
