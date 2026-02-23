import { zodToJsonSchema } from 'zod-to-json-schema';
import { createLogger } from '@gtm/shared';
import type { ToolRegistry, ToolProvider, ToolCapability, ToolAction } from '@gtm/tool-integrations';

const logger = createLogger('tool-bridge');

/** JSON Schema representation of a tool parameter for OpenClaw registration. */
export interface OpenClawToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  meta: {
    providerId: string;
    capabilityId: string;
    costTier: string;
    approvalRequirement: string;
  };
}

/**
 * OpenClaw tool content block — the return format expected by OpenClaw.
 */
export interface OpenClawToolContent {
  content: Array<{ type: 'text'; text: string }>;
}

/**
 * Result of converting one ToolCapability to an OpenClaw tool definition.
 */
export interface BridgedTool {
  definition: OpenClawToolDefinition;
  execute: (input: Record<string, unknown>, tenantId: string) => Promise<unknown>;
}

/**
 * Converts a single ToolCapability (with a Zod schema) into an
 * OpenClaw-compatible tool definition with a JSON Schema parameter block.
 */
export function bridgeCapability(
  provider: ToolProvider,
  capability: ToolCapability,
): BridgedTool {
  // Convert Zod input schema → JSON Schema for OpenClaw
  // OpenClaw requires a flat schema with type: "object" at the top level
  let parameters: Record<string, unknown>;
  try {
    const raw = zodToJsonSchema(capability.inputSchema, {
      $refStrategy: 'none',
    }) as Record<string, unknown>;

    // Ensure we have a valid top-level object schema
    if (raw['type'] === 'object') {
      parameters = raw;
    } else if (raw['definitions']) {
      // zodToJsonSchema with name wraps in $ref — extract the actual schema
      const defs = raw['definitions'] as Record<string, unknown>;
      const firstDef = Object.values(defs)[0] as Record<string, unknown> | undefined;
      parameters = firstDef?.['type'] === 'object' ? firstDef : { type: 'object', properties: {}, additionalProperties: true };
    } else {
      parameters = { type: 'object', properties: {}, additionalProperties: true };
    }

    // Remove $schema key if present — OpenClaw doesn't want it
    delete parameters['$schema'];
  } catch {
    // Fallback: if zod-to-json-schema fails, use a permissive schema
    logger.warn({ capabilityId: capability.id }, 'Failed to convert Zod schema, using permissive fallback');
    parameters = { type: 'object', properties: {}, additionalProperties: true };
  }

  const toolName = `${provider.id}_${capability.id}`;

  const definition: OpenClawToolDefinition = {
    name: toolName,
    description: `[${provider.name}] ${capability.description}`,
    parameters,
    meta: {
      providerId: provider.id,
      capabilityId: capability.id,
      costTier: capability.costTier,
      approvalRequirement: capability.approvalRequirement,
    },
  };

  const execute = async (input: Record<string, unknown>, tenantId: string): Promise<unknown> => {
    const action: ToolAction = {
      toolId: provider.id,
      capabilityId: capability.id,
      input,
      tenantId,
    };

    logger.info({ toolName, tenantId }, 'Executing bridged tool');
    const result = await provider.execute(action);

    if (!result.success) {
      throw new Error(result.error ?? `Tool ${toolName} failed`);
    }

    return result.data;
  };

  return { definition, execute };
}

/**
 * Bridges an entire ToolRegistry, converting every registered provider's
 * capabilities into OpenClaw tool definitions.
 *
 * Returns a map of `toolName → BridgedTool` for registration with the
 * OpenClaw plugin API.
 */
export function bridgeRegistry(registry: ToolRegistry): Map<string, BridgedTool> {
  const tools = new Map<string, BridgedTool>();

  for (const provider of registry.getAll()) {
    for (const capability of provider.getCapabilities()) {
      const bridged = bridgeCapability(provider, capability);
      tools.set(bridged.definition.name, bridged);

      logger.info(
        { toolName: bridged.definition.name, provider: provider.id },
        'Bridged tool capability',
      );
    }
  }

  logger.info({ totalTools: tools.size }, 'Registry bridge complete');
  return tools;
}

/**
 * Formats a result as an OpenClaw tool content response.
 */
export function toOpenClawContent(data: unknown): OpenClawToolContent {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  return { content: [{ type: 'text', text }] };
}

/**
 * Registers all bridged tools with an OpenClaw plugin API instance.
 *
 * Uses the real OpenClaw `api.registerTool()` signature:
 * - `execute(_id, params)` where `_id` is the tool invocation ID
 * - Returns `{ content: [{ type: "text", text: "..." }] }`
 *
 * @param api - The OpenClaw plugin API object (from the plugin register callback)
 * @param tools - Bridged tools from `bridgeRegistry()`
 * @param tenantId - Default tenant ID for tool execution
 */
export function registerToolsWithOpenClaw(
  api: OpenClawPluginApi,
  tools: Map<string, BridgedTool>,
  tenantId: string,
): void {
  for (const [toolName, bridged] of tools) {
    api.registerTool({
      name: toolName,
      description: bridged.definition.description,
      parameters: bridged.definition.parameters,
      execute: async (_id: string, params: Record<string, unknown>) => {
        const data = await bridged.execute(params, tenantId);
        return toOpenClawContent(data);
      },
    });

    logger.info({ toolName }, 'Registered tool with OpenClaw');
  }
}

/**
 * OpenClaw plugin API interface matching the real OpenClaw register(api) contract.
 *
 * The real `api` object also has registerChannel, registerProvider,
 * registerGatewayMethod, registerCli, registerCommand, registerService,
 * logger, config, runtime — we only type what we use.
 */
export interface OpenClawPluginApi {
  registerTool(tool: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
    execute: (_id: string, params: Record<string, unknown>) => Promise<OpenClawToolContent>;
  }, options?: { optional?: boolean }): void;
  logger?: { info: (...args: unknown[]) => void; error: (...args: unknown[]) => void };
  config?: Record<string, unknown>;
}
