import { createLogger, generateId } from '@gtm/shared';
import { getToolRouter } from '../graph/nodes/executor.js';
import { resolveVariables, evaluateCondition } from './variables.js';
import type {
  PlaybookDefinition,
  PlaybookExecution,
  PlaybookStepDef,
  PlaybookStepResult,
} from './types.js';

const logger = createLogger('playbook-engine');

export interface PlaybookEngineOptions {
  /** Called when a step completes (for real-time status updates) */
  onStepComplete?: (stepId: string, result: PlaybookStepResult) => void;
  /** Timeout per step in milliseconds (default: 30000) */
  stepTimeoutMs?: number;
}

/**
 * Execute a playbook definition with the given variables.
 */
export async function executePlaybook(
  tenantId: string,
  playbook: PlaybookDefinition,
  variables: Record<string, unknown>,
  options: PlaybookEngineOptions = {},
): Promise<PlaybookExecution> {
  const executionId = generateId();
  const stepTimeoutMs = options.stepTimeoutMs ?? 30_000;

  logger.info(
    { executionId, playbookId: playbook.id, tenantId, stepCount: playbook.steps.length },
    'Starting playbook execution',
  );

  const execution: PlaybookExecution = {
    id: executionId,
    playbookId: playbook.id,
    tenantId,
    status: 'running',
    variables: { ...variables },
    stepResults: [],
    startedAt: new Date(),
  };

  // Build context accessible to variable resolution
  const context: Record<string, unknown> = {
    ...variables,
    tenantId,
    executionId,
  };

  for (const step of playbook.steps) {
    // Check condition
    if (step.condition) {
      const shouldRun = evaluateCondition(step.condition, context);
      if (!shouldRun) {
        const skipResult: PlaybookStepResult = {
          stepId: step.id,
          status: 'skipped',
          output: null,
          startedAt: new Date(),
          completedAt: new Date(),
          retryCount: 0,
        };
        execution.stepResults.push(skipResult);
        context[step.id] = { result: null, status: 'skipped' };
        logger.info({ stepId: step.id, condition: step.condition }, 'Step skipped (condition false)');
        continue;
      }
    }

    const result = await executeStep(tenantId, step, context, stepTimeoutMs);
    execution.stepResults.push(result);

    // Store result in context for subsequent steps
    context[step.id] = { result: result.output, status: result.status };

    options.onStepComplete?.(step.id, result);

    if (result.status === 'failed' && step.onFailure === 'stop') {
      execution.status = 'failed';
      execution.error = result.error ?? 'Step failed';
      execution.completedAt = new Date();
      logger.error({ executionId, stepId: step.id, error: result.error }, 'Playbook failed at step');
      return execution;
    }
  }

  execution.status = 'completed';
  execution.completedAt = new Date();
  logger.info({ executionId, stepCount: execution.stepResults.length }, 'Playbook completed');

  return execution;
}

async function executeStep(
  tenantId: string,
  step: PlaybookStepDef,
  context: Record<string, unknown>,
  timeoutMs: number,
): Promise<PlaybookStepResult> {
  const maxRetries = step.maxRetries ?? (step.onFailure === 'retry' ? 3 : 0);
  let lastError: string | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const startedAt = new Date();

    try {
      const resolvedConfig = resolveVariables(step.config, context) as Record<string, unknown>;

      const output = await Promise.race([
        executeStepAction(tenantId, step.type, resolvedConfig),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Step timed out after ${timeoutMs}ms`)), timeoutMs),
        ),
      ]);

      return {
        stepId: step.id,
        status: 'completed',
        output,
        startedAt,
        completedAt: new Date(),
        retryCount: attempt,
      };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      logger.warn(
        { stepId: step.id, attempt, maxRetries, error: lastError },
        'Step execution failed',
      );
    }
  }

  return {
    stepId: step.id,
    status: step.onFailure === 'skip' ? 'skipped' : 'failed',
    output: null,
    error: lastError,
    startedAt: new Date(),
    completedAt: new Date(),
    retryCount: maxRetries,
  };
}

async function executeStepAction(
  tenantId: string,
  type: string,
  config: Record<string, unknown>,
): Promise<unknown> {
  const router = getToolRouter();

  const routeAction = (toolId: string, capabilityId: string, input: Record<string, unknown>) =>
    router.route({ toolId, capabilityId, input, tenantId });

  switch (type) {
    case 'search_contacts':
      return routeAction(
        config.toolId as string ?? 'hubspot',
        'search_contacts',
        config.query as Record<string, unknown> ?? config,
      );

    case 'enrich_contact':
      return routeAction(
        config.toolId as string ?? 'apollo',
        'enrich_person',
        config,
      );

    case 'send_email':
      return routeAction(
        config.toolId as string ?? 'sendgrid',
        'send_email',
        {
          to: config.to,
          subject: config.subject,
          body: config.body ?? config.html,
          ...(config.templateId ? { templateId: config.templateId } : {}),
        },
      );

    case 'update_contact':
      return routeAction(
        config.toolId as string ?? 'hubspot',
        'update_contact',
        config,
      );

    case 'wait': {
      const ms = (config.durationMinutes as number ?? 1) * 60 * 1000;
      await new Promise((resolve) => setTimeout(resolve, Math.min(ms, 300_000))); // cap at 5 min
      return { waited: true, durationMinutes: config.durationMinutes };
    }

    case 'condition':
      return { evaluated: true };

    case 'create_task':
      return { taskCreated: true, ...config };

    case 'agent_action':
      return routeAction(
        config.toolId as string ?? 'agent',
        config.action as string ?? 'execute',
        config,
      );

    case 'webhook': {
      const response = await fetch(config.url as string, {
        method: (config.method as string ?? 'POST').toUpperCase(),
        headers: {
          'Content-Type': 'application/json',
          ...(config.headers as Record<string, string> ?? {}),
        },
        body: config.body ? JSON.stringify(config.body) : undefined,
      });
      return { status: response.status, ok: response.ok };
    }

    case 'research_prospect':
      return routeAction(
        config.toolId as string ?? 'agent',
        'research_prospects',
        config,
      );

    case 'draft_email':
      return routeAction(
        config.toolId as string ?? 'agent',
        'draft_emails',
        config,
      );

    case 'sync_crm':
      return routeAction(
        config.toolId as string ?? 'hubspot',
        config.action as string ?? 'sync_contacts',
        config,
      );

    default:
      throw new Error(`Unknown playbook step type: ${type}`);
  }
}
