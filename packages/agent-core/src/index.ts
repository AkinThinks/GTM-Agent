export { createAgentGraph } from './graph/index.js';
export type { AgentGraph } from './graph/index.js';
export { AgentState } from './graph/state.js';
export type { AgentStateType } from './graph/state.js';
export { setToolRouter, getToolRouter } from './graph/nodes/executor.js';
export { setApprovalStrategy, getApprovalStrategy, InterruptApprovalStrategy } from './graph/nodes/human-approval.js';
export type { ApprovalStrategy, ApprovalResult } from './graph/nodes/human-approval.js';
export { callLLM, callLLMWithTools, callLLMStreaming, resetClient } from './llm/client.js';
export type { LLMResponse, LLMMessage, LLMCallOptions, ToolDefinition } from './llm/client.js';
export { getConfig, getConfigSafe } from './config.js';
export type { AppConfig } from './config.js';
export { saveMessage, getRecentMessages, getRunMessages } from './memory/conversation.js';
export { storeEmbedding, searchSimilar } from './memory/semantic.js';
export type { SemanticSearchResult, SemanticEntry } from './memory/semantic.js';
export { memorize, recall, formatMemoryContext, memorizeBatch } from './memory/index.js';
export {
  getEmbeddingProvider, setEmbeddingProvider, resetEmbeddingProvider,
  OpenAIEmbeddingProvider, HashEmbeddingProvider,
} from './memory/embeddings.js';
export type { EmbeddingProvider } from './memory/embeddings.js';
export { SYSTEM_PROMPT, PLANNER_PROMPT, REVIEWER_PROMPT, REPORTER_PROMPT } from './llm/prompts/system.js';

// Playbook engine
export {
  executePlaybook, resolveVariables, evaluateCondition,
  PLAYBOOK_TEMPLATES, getPlaybookTemplates, getPlaybookTemplate,
  getTemplatesByCategory, getTemplatesByTag,
  syncRunResultsToCrm, setCrmSyncConfig, getCrmSyncConfig,
} from './playbook/index.js';
export type {
  PlaybookDefinition, PlaybookExecution, PlaybookStepDef,
  PlaybookStepResult, PlaybookStepType, PlaybookVariable, PlaybookEngineOptions,
  PlaybookTemplate, CrmSyncConfig, CrmSyncResult,
} from './playbook/index.js';

// Campaign A/B testing
export {
  assignVariant, calculateSignificance, evaluateExperiment, requiredSampleSize,
} from './campaigns/index.js';
export type { Variant, ExperimentMetrics, ExperimentResult } from './campaigns/index.js';

// Real-time agent streaming
export {
  emitAgentEvent, getEventBus, subscribeToRun, subscribeToTenant,
  formatSSE, formatSSEHeartbeat, formatSSEConnected,
} from './streaming/index.js';
export type { AgentEvent, AgentEventType } from './streaming/index.js';

// Usage metering
export {
  recordTokenUsage, setTokenFlushHandler, startTokenCounter, stopTokenCounter,
  getBufferSize, getInMemoryUsage,
  getCurrentPeriod, aggregateTokenRecords, checkUsageLimit, checkAllLimits,
  getUsageWarnings, calculateOverage, generateBillingSummary,
} from './metering/index.js';
export type {
  TokenUsageRecord, TenantTokenSummary, UsagePeriod, UsageLimitCheck,
} from './metering/index.js';

// Briefing generation
export { generateBriefing, checkAndGenerateBriefings } from './briefings/index.js';
export type { BriefingContent, BriefingType } from './briefings/index.js';

// Marketplace recommendation engine
export { getToolAlternatives, createRecommendation } from './marketplace/index.js';

// Universal connector framework
export {
  executeConnectorApi, refreshOAuth2Token,
  processInboundWebhook, deliverOutboundWebhook, generateWebhookSecret, buildWebhookUrl,
  executeInSandbox, validateSourceCode, getToolTemplate,
  executeBrowserAction, executeBrowserWorkflow, createScrapingWorkflow, BROWSER_RECIPES,
} from './connectors/index.js';
export type {
  ConnectorCredentials, ApiEndpointDef, ExecuteRequest, ExecuteResult,
  InboundWebhookRequest, InboundWebhookResult, OutboundWebhookConfig, OutboundDeliveryResult,
  SandboxConfig, SandboxInput, SandboxResult,
  BrowserAction, BrowserActionResult, BrowserSessionState,
} from './connectors/index.js';
