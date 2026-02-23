import { createLogger } from '@gtm/shared';
import { ToolRegistry, ToolRouter, HubSpotProvider, ApolloProvider, EmailSenderProvider } from '@gtm/tool-integrations';
import { createAgentGraph, setToolRouter, getConfig } from '@gtm/agent-core';

const logger = createLogger('agent-worker');

export async function startWorker() {
  const config = getConfig();
  logger.info({ env: config.NODE_ENV }, 'Starting agent worker');

  const registry = new ToolRegistry();
  registry.register(new HubSpotProvider());
  registry.register(new ApolloProvider());
  registry.register(new EmailSenderProvider());

  const router = new ToolRouter(registry);
  setToolRouter(router);

  const graph = createAgentGraph();

  logger.info({ toolCount: registry.getAll().length }, 'Agent worker initialized');

  return { registry, router, graph };
}

const isMain = process.argv[1]?.includes('agent-worker');
if (isMain) {
  startWorker().catch((err) => {
    logger.fatal({ err }, 'Failed to start agent worker');
    process.exit(1);
  });
}

// Re-export from agent-core for backward compatibility
export { createAgentGraph, AgentState, setToolRouter, getToolRouter, setApprovalStrategy, getApprovalStrategy, InterruptApprovalStrategy } from '@gtm/agent-core';
export type { AgentStateType, AgentGraph, ApprovalStrategy, ApprovalResult } from '@gtm/agent-core';
