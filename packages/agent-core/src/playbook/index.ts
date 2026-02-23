export { executePlaybook } from './engine.js';
export type { PlaybookEngineOptions } from './engine.js';
export { resolveVariables, evaluateCondition } from './variables.js';
export type {
  PlaybookDefinition,
  PlaybookExecution,
  PlaybookStepDef,
  PlaybookStepResult,
  PlaybookStepType,
  PlaybookVariable,
} from './types.js';

// Pre-built templates
export {
  PLAYBOOK_TEMPLATES,
  getPlaybookTemplates,
  getPlaybookTemplate,
  getTemplatesByCategory,
  getTemplatesByTag,
} from './templates.js';
export type { PlaybookTemplate } from './templates.js';

// CRM auto-sync
export {
  syncRunResultsToCrm,
  setCrmSyncConfig,
  getCrmSyncConfig,
} from './crm-sync.js';
export type { CrmSyncConfig, CrmSyncResult } from './crm-sync.js';
