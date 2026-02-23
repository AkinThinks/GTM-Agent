import { router } from '../trpc';
import { agentRunsRouter } from './agent-runs';
import { contactsRouter } from './contacts';
import { integrationsRouter } from './integrations';
import { analyticsRouter } from './analytics';
import { billingRouter } from './billing';
import { onboardingRouter } from './onboarding';
import { approvalsRouter } from './approvals';
import { campaignsRouter } from './campaigns';
import { briefingsRouter } from './briefings';
import { signalsRouter } from './signals';
import { pipelineRouter } from './pipeline';
import { marketplaceRouter } from './marketplace';
import { skillStoreRouter } from './skill-store';
import { workflowProfileRouter } from './workflow-profile';
import { toolUsageRouter } from './tool-usage';
import { computeBillingRouter } from './compute-billing';
import { inboundLeadsRouter } from './inbound-leads';
import { tasksRouter } from './tasks';
import { activityRouter } from './activity';
import { messagesRouter } from './messages';
import { monitoringRouter } from './monitoring';
import { contentRouter } from './content';
import { researchRouter } from './research';
import { filesRouter } from './files';
import { userToolsRouter } from './user-tools';

export const appRouter = router({
  agentRuns: agentRunsRouter,
  contacts: contactsRouter,
  integrations: integrationsRouter,
  analytics: analyticsRouter,
  billing: billingRouter,
  onboarding: onboardingRouter,
  approvals: approvalsRouter,
  campaigns: campaignsRouter,
  briefings: briefingsRouter,
  signals: signalsRouter,
  pipeline: pipelineRouter,
  marketplace: marketplaceRouter,
  skillStore: skillStoreRouter,
  workflowProfile: workflowProfileRouter,
  toolUsage: toolUsageRouter,
  computeBilling: computeBillingRouter,
  inboundLeads: inboundLeadsRouter,
  tasks: tasksRouter,
  activity: activityRouter,
  messages: messagesRouter,
  monitoring: monitoringRouter,
  content: contentRouter,
  research: researchRouter,
  files: filesRouter,
  userTools: userToolsRouter,
});

export type AppRouter = typeof appRouter;
