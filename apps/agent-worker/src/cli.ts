import * as readline from 'readline';
import { generateId, createLogger } from '@gtm/shared';
import { ToolRegistry, ToolRouter, HubSpotProvider, ApolloProvider, EmailSenderProvider } from '@gtm/tool-integrations';
import { createAgentGraph, setToolRouter } from '@gtm/agent-core';
import type { AgentStateType } from '@gtm/agent-core';

const logger = createLogger('cli');

const DEMO_TENANT_ID = '00000000-0000-0000-0000-000000000001';

async function initializeTools(): Promise<ToolRegistry> {
  const registry = new ToolRegistry();

  const hubspot = new HubSpotProvider();
  const apollo = new ApolloProvider();
  const emailSender = new EmailSenderProvider();

  registry.register(hubspot);
  registry.register(apollo);
  registry.register(emailSender);

  if (process.env['HUBSPOT_API_KEY']) {
    await hubspot.initialize({
      tenantId: DEMO_TENANT_ID,
      credentials: { apiKey: process.env['HUBSPOT_API_KEY'] },
    });
    logger.info('HubSpot provider initialized');
  }

  if (process.env['APOLLO_API_KEY']) {
    await apollo.initialize({
      tenantId: DEMO_TENANT_ID,
      credentials: { apiKey: process.env['APOLLO_API_KEY'] },
    });
    logger.info('Apollo provider initialized');
  }

  if (process.env['SENDGRID_API_KEY']) {
    await emailSender.initialize({
      tenantId: DEMO_TENANT_ID,
      credentials: {
        apiKey: process.env['SENDGRID_API_KEY'],
        fromEmail: process.env['SENDGRID_FROM_EMAIL'] ?? 'agent@example.com',
        fromName: process.env['SENDGRID_FROM_NAME'] ?? 'GTM Agent',
      },
    });
    logger.info('Email sender provider initialized');
  }

  return registry;
}

function formatToolsList(registry: ToolRegistry): string {
  return registry.getAll()
    .map((t) => {
      const caps = t.getCapabilities().map((c) => `    - ${c.id}: ${c.description}`).join('\n');
      return `  ${t.name} (${t.id}):\n${caps}`;
    })
    .join('\n\n');
}

async function runAgent(
  input: string,
  graph: ReturnType<typeof createAgentGraph>,
  registry: ToolRegistry,
): Promise<void> {
  const runId = generateId();
  console.log(`\n--- Run ${runId} ---`);

  const availableTools = registry.getAll().map((provider) => ({
    toolId: provider.id,
    capabilities: provider.getCapabilities().map((c) => `${c.id}: ${c.description}`),
  }));

  const initialState: Partial<AgentStateType> = {
    input,
    tenantId: DEMO_TENANT_ID,
    userId: null,
    runId,
    availableTools,
    plan: null,
    currentStepIndex: 0,
    stepResults: [],
    currentToolAction: null,
    reviewDecision: null,
    approvalRequired: false,
    approvalGranted: null,
    output: null,
    status: 'planning',
    error: null,
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    totalCostCents: 0,
    conversationHistory: [],
  };

  try {
    console.log('Planning...');
    const result = await graph.invoke(initialState);

    console.log('\n=== Agent Output ===');
    console.log(result.output ?? 'No output generated');
    console.log('\n=== Run Stats ===');
    console.log(`Status: ${result.status}`);
    console.log(`Steps executed: ${result.stepResults?.length ?? 0}`);
    console.log(`Prompt tokens: ${result.totalPromptTokens}`);
    console.log(`Completion tokens: ${result.totalCompletionTokens}`);
    console.log(`Estimated cost: $${((result.totalCostCents ?? 0) / 100).toFixed(4)}`);

    if (result.error) {
      console.log(`Error: ${result.error}`);
    }
  } catch (error) {
    console.error('Agent run failed:', error);
  }
}

async function main() {
  console.log('GTM Agent CLI — Interactive Test Harness');
  console.log('========================================\n');

  if (!process.env['LLM_API_KEY']) {
    console.error('Error: LLM_API_KEY environment variable is required');
    process.exit(1);
  }

  const registry = await initializeTools();
  const router = new ToolRouter(registry);
  setToolRouter(router);

  const graph = createAgentGraph();

  console.log('Available tools:');
  console.log(formatToolsList(registry));
  console.log('\nType your GTM request (or "quit" to exit):\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const prompt = () => {
    rl.question('> ', async (input) => {
      const trimmed = input.trim();
      if (trimmed.toLowerCase() === 'quit' || trimmed.toLowerCase() === 'exit') {
        console.log('Goodbye!');
        rl.close();
        process.exit(0);
      }

      if (!trimmed) {
        prompt();
        return;
      }

      await runAgent(trimmed, graph, registry);
      prompt();
    });
  };

  prompt();
}

main().catch(console.error);
