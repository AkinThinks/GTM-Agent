import { createLogger } from '@gtm/shared';
import {
  ToolRegistry,
  HubSpotProvider,
  ApolloProvider,
  EmailSenderProvider,
} from '@gtm/tool-integrations';
import { TenantResolver } from './tenant-resolver.js';
import { bridgeRegistry, registerToolsWithOpenClaw } from './bridge.js';
import { registerOrchestratorTool } from './orchestrator-tool.js';
import { registerContentRepurposeTool } from './skills/content-repurpose/index.js';
import { registerOnboardingTool } from './skills/onboarding/index.js';
import { registerToolUsageReporterTool } from './skills/tool-usage-reporter/index.js';
import { registerComputeTrackerTools } from './skills/compute-tracker/index.js';
import { registerActivityLoggerTool } from './skills/activity-logger/index.js';
import { registerTaskManagerTools } from './skills/task-manager/index.js';
import { registerContentManagerTools } from './skills/content-manager/index.js';
import { registerMonitoringAgentTools } from './skills/monitoring-agent/index.js';
import { registerProspectManagerTools } from './skills/prospect-manager/index.js';
import type { OpenClawPluginApi } from './bridge.js';

const logger = createLogger('openclaw-plugin');

/**
 * OpenClaw plugin entry point — uses the real OpenClaw `register(api)` convention.
 *
 * OpenClaw discovers this via the `main` field in package.json and calls
 * the default export's `register` method, passing the plugin API object.
 *
 * IMPORTANT: This function MUST be synchronous. OpenClaw ignores async
 * register functions — any `api.registerTool()` calls after the first
 * `await` will not be picked up by the agent runtime.
 */
const gtmPlugin = {
  id: 'gtm-agent',
  name: 'GTM Agent',

  register(api: OpenClawPluginApi): void {
    logger.info('Registering GTM OpenClaw plugin (synchronous)');

    const tenantId = process.env['GTM_DEFAULT_TENANT_ID'] ?? 'default';

    // 1. Create tool providers and register them (all synchronous)
    const registry = new ToolRegistry();
    const hubspot = new HubSpotProvider();
    const apollo = new ApolloProvider();
    const emailSender = new EmailSenderProvider();

    registry.register(hubspot);
    registry.register(apollo);
    registry.register(emailSender);

    // 2. Bridge all tool capabilities → OpenClaw tools (synchronous —
    //    capabilities are defined statically, no initialization needed)
    const bridgedTools = bridgeRegistry(registry);
    registerToolsWithOpenClaw(api, bridgedTools, tenantId);

    // 3. Register the orchestrator meta-tool
    registerOrchestratorTool(api, registry, tenantId);

    // 4. Register content repurposing skill
    registerContentRepurposeTool(api, tenantId);

    // 5. Register onboarding completion tool
    registerOnboardingTool(api, tenantId);

    // 6. Register tool usage reporter
    registerToolUsageReporterTool(api, tenantId);

    // 7. Register compute session tracker
    registerComputeTrackerTools(api, tenantId);

    // 8. Register activity logger
    registerActivityLoggerTool(api, tenantId);

    // 9. Register task manager (create + update tasks)
    registerTaskManagerTools(api, tenantId);

    // 10. Register content manager (save content, research, files)
    registerContentManagerTools(api, tenantId);

    // 11. Register monitoring agent (create watches, log alerts)
    registerMonitoringAgentTools(api, tenantId);

    // 12. Register prospect manager (save prospects, log messages)
    registerProspectManagerTools(api, tenantId);

    logger.info(
      { toolCount: bridgedTools.size + 16, tenantId },
      'GTM plugin registered (all tools synchronous)',
    );

    // 13. Lazy credential loading — providers are initialized in the
    //     background AFTER tool registration is complete. Tools will
    //     work once this resolves; until then execute() calls may fail
    //     with "provider not initialized" which is acceptable for dev.
    const resolver = new TenantResolver();
    void resolver.resolve(tenantId).then((creds) => {
      if (!creds) return;
      for (const [providerId, credentials] of Object.entries(creds.integrations)) {
        try {
          const provider = registry.has(providerId) ? registry.get(providerId) : null;
          if (provider) {
            void provider.initialize({ tenantId, credentials }).then(() => {
              logger.info({ providerId }, 'Provider initialized (lazy)');
            });
          }
        } catch (error) {
          logger.warn({ providerId, error }, 'Failed to initialize provider');
        }
      }
    });
  },
};

export default gtmPlugin;

// Also export the register function directly for the function-form convention
export const register = gtmPlugin.register.bind(gtmPlugin);

// Re-export components for external use and testing
export { TenantResolver } from './tenant-resolver.js';
export type { TenantCredentials } from './tenant-resolver.js';
export { bridgeCapability, bridgeRegistry, registerToolsWithOpenClaw, toOpenClawContent } from './bridge.js';
export type { OpenClawPluginApi, OpenClawToolDefinition, OpenClawToolContent, BridgedTool } from './bridge.js';
export { registerOrchestratorTool, executeOrchestrator } from './orchestrator-tool.js';
export type { OrchestratorResult } from './orchestrator-tool.js';
export { ApprovalHandler } from './approval-handler.js';
export type { ApprovalRequest, ApprovalResponse, OpenClawMessagingApi } from './approval-handler.js';
export { ApprovalStore } from './approval-store.js';
