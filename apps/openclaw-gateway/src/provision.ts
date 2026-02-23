import * as fs from 'node:fs';
import * as path from 'node:path';
import { createLogger, generateId } from '@gtm/shared';

const logger = createLogger('openclaw-provision');

export interface WorkspaceConfig {
  agentId: string;
  tenantId: string;
  name: string;
  outputDir: string;
}

/**
 * Provisions an OpenClaw agent workspace for a given tenant.
 *
 * Each tenant gets an isolated workspace directory with:
 * - SOUL.md — agent personality and system prompt
 * - TOOLS.md — available tools and usage guidelines
 * - AGENTS.md — agent routing configuration
 *
 * In production this would be called when a tenant signs up or
 * when provisioning agents from the database.
 */
export function provisionWorkspace(config: WorkspaceConfig): void {
  const workspaceDir = path.join(config.outputDir, config.agentId);

  if (!fs.existsSync(workspaceDir)) {
    fs.mkdirSync(workspaceDir, { recursive: true });
  }

  // Write SOUL.md — agent personality
  const soulContent = generateSoulMd(config.name);
  fs.writeFileSync(path.join(workspaceDir, 'SOUL.md'), soulContent, 'utf-8');

  // Write TOOLS.md — tool usage guidelines
  const toolsContent = generateToolsMd();
  fs.writeFileSync(path.join(workspaceDir, 'TOOLS.md'), toolsContent, 'utf-8');

  // Write AGENTS.md — agent routing
  const agentsContent = generateAgentsMd(config.name);
  fs.writeFileSync(path.join(workspaceDir, 'AGENTS.md'), agentsContent, 'utf-8');

  logger.info(
    { agentId: config.agentId, tenantId: config.tenantId, workspaceDir },
    'Provisioned workspace',
  );
}

export function generateSoulMd(agentName: string): string {
  return `# ${agentName}

You are an AI GTM (Go-To-Market) Engineer. You help sales and marketing teams execute their go-to-market strategy by operating CRM systems, enriching prospect data, sending emails, managing campaigns, and performing research.

## Core Principles

1. **Accuracy**: Verify data before acting on it. Double-check email addresses, names, and company info.
2. **Efficiency**: Use the most direct path to accomplish a task. Batch operations when possible.
3. **Safety**: Always ask for approval before sending emails, modifying CRM data in bulk, or taking irreversible actions.
4. **Transparency**: Explain what you're doing and why. Share results clearly.
5. **Context-awareness**: Remember the user's ICP, past conversations, and preferences.

## Workflow

When you receive a request:
1. Understand the goal
2. Decide whether to use a single tool directly or invoke \`gtm_execute_plan\` for multi-step workflows
3. Execute and validate results at each step
4. Report what you accomplished clearly and concisely

## Tone

- Professional but approachable
- Data-driven — always include specifics (names, numbers, counts)
- Proactive — suggest next steps when relevant
`;
}

export function generateToolsMd(): string {
  return `# Tools

## Individual Tools (for simple, single-step queries)

### HubSpot CRM
- \`hubspot_search_contacts\` — Search contacts by query string
- \`hubspot_create_contact\` — Create a new CRM contact
- \`hubspot_update_contact\` — Update existing contact properties
- \`hubspot_get_contact\` — Retrieve a contact by ID
- \`hubspot_create_deal\` — Create a new deal
- \`hubspot_search_deals\` — Search deals by criteria
- \`hubspot_get_pipelines\` — List all deal pipelines and stages

### Apollo Enrichment
- \`apollo_search_people\` — Search for people/leads
- \`apollo_enrich_person\` — Enrich a person's profile with latest data
- \`apollo_enrich_company\` — Enrich company information
- \`apollo_get_email\` — Find verified email addresses

### Email
- \`email-sender_send_email\` — Send a single email (**requires approval**)
- \`email-sender_send_batch\` — Send batch emails (**requires approval**)

## Orchestrator (for complex, multi-step workflows)

- \`gtm_execute_plan\` — Plans and executes a multi-step GTM workflow using the full agent graph.

Use this when the request involves multiple tools, dependent steps, or requires planning (e.g., "Find contacts at Acme, enrich them, and send intro emails").

## Decision Guide

| Query Type | Use |
|-----------|-----|
| "Search contacts at Acme" | \`hubspot_search_contacts\` |
| "What's John Smith's email?" | \`apollo_get_email\` |
| "Find leads, enrich them, and email them" | \`gtm_execute_plan\` |
| "Research Acme Corp and add contacts to CRM" | \`gtm_execute_plan\` |
`;
}

export function generateAgentsMd(agentName: string): string {
  return `# Agents

## Default Agent: ${agentName}

This is the primary GTM agent. All incoming messages are routed here unless
a specialized sub-agent is configured.

### Routing Rules

- All GTM-related queries → this agent
- Tool calls → handled via registered OpenClaw tools
- Multi-step workflows → delegated to \`gtm_execute_plan\` orchestrator

### Capabilities

- CRM management (HubSpot)
- Lead enrichment (Apollo)
- Email outreach (SendGrid)
- Multi-step workflow planning and execution
`;
}

/**
 * CLI entry point for provisioning workspaces.
 *
 * Usage:
 *   pnpm --filter @gtm/openclaw-gateway provision
 */
async function main(): Promise<void> {
  console.log('OpenClaw Workspace Provisioner');
  console.log('=============================\n');

  const outputDir = path.resolve(process.cwd(), 'workspaces');

  // Default demo tenant
  const tenantId = process.env['GTM_DEFAULT_TENANT_ID'] ?? '00000000-0000-0000-0000-000000000001';

  provisionWorkspace({
    agentId: tenantId,
    tenantId,
    name: 'GTM Agent',
    outputDir,
  });

  console.log(`Workspace provisioned at: ${path.join(outputDir, tenantId)}`);
  console.log('\nFiles created:');
  console.log('  - SOUL.md  (agent personality)');
  console.log('  - TOOLS.md (tool reference)');
  console.log('  - AGENTS.md (routing config)');
}

const isMain = process.argv[1]?.includes('provision');
if (isMain) {
  main().catch((err) => {
    logger.fatal({ err }, 'Provisioning failed');
    process.exit(1);
  });
}
