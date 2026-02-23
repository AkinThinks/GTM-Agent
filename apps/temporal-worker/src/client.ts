import { Client, Connection } from '@temporalio/client';
import { createLogger, generateId } from '@gtm/shared';
import type { CampaignWorkflowInput, CampaignWorkflowResult } from './workflows/index.js';
import type { RunAgentInput, RunAgentOutput } from './activities/index.js';

const logger = createLogger('temporal-client');

const TASK_QUEUE = 'gtm-agent';

export async function createTemporalClient(): Promise<Client> {
  const connection = await Connection.connect({
    address: process.env['TEMPORAL_ADDRESS'] ?? 'localhost:7233',
  });

  return new Client({
    connection,
    namespace: process.env['TEMPORAL_NAMESPACE'] ?? 'default',
  });
}

/**
 * Start a campaign workflow.
 */
export async function startCampaign(
  client: Client,
  input: CampaignWorkflowInput,
): Promise<string> {
  const workflowId = `campaign-${input.campaignId}-${generateId().slice(0, 8)}`;

  const handle = await client.workflow.start('campaignWorkflow', {
    args: [input],
    taskQueue: TASK_QUEUE,
    workflowId,
  });

  logger.info({ workflowId, campaignId: input.campaignId }, 'Campaign workflow started');
  return handle.workflowId;
}

/**
 * Start an async agent task workflow.
 */
export async function startAgentTask(
  client: Client,
  input: RunAgentInput,
): Promise<string> {
  const workflowId = `agent-task-${generateId().slice(0, 8)}`;

  const handle = await client.workflow.start('agentTaskWorkflow', {
    args: [input],
    taskQueue: TASK_QUEUE,
    workflowId,
  });

  logger.info({ workflowId, tenantId: input.tenantId }, 'Agent task workflow started');
  return handle.workflowId;
}

/**
 * Get the result of a workflow.
 */
export async function getWorkflowResult<T>(
  client: Client,
  workflowId: string,
): Promise<T> {
  const handle = client.workflow.getHandle(workflowId);
  return handle.result() as Promise<T>;
}
