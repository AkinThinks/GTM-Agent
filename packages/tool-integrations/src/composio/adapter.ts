import { z } from 'zod';
import { createLogger } from '@gtm/shared';
import type { ToolCategory } from '@gtm/shared';
import type { ToolProvider, ToolProviderConfig, ToolCapability, ToolAction, ToolResult, HealthCheckResult } from '../types.js';
import type { ComposioClient } from './client.js';

const logger = createLogger('composio-adapter');

export interface ComposioProviderDef {
  id: string;
  name: string;
  category: ToolCategory;
  composioAppName: string;
  capabilities: Array<{
    id: string;
    name: string;
    description: string;
    composioActionName: string;
    inputSchema: z.ZodType;
    outputSchema: z.ZodType;
    costTier: 'free' | 'low' | 'medium' | 'high';
    approvalRequirement: 'none' | 'optional' | 'required';
  }>;
}

export class ComposioToolProvider implements ToolProvider {
  id: string;
  name: string;
  category: ToolCategory;
  supportedModes = ['api' as const];

  private composioClient: ComposioClient;
  private composioAppName: string;
  private capabilityDefs: ComposioProviderDef['capabilities'];
  private entityId: string = '';

  constructor(def: ComposioProviderDef, composioClient: ComposioClient) {
    this.id = def.id;
    this.name = def.name;
    this.category = def.category;
    this.composioAppName = def.composioAppName;
    this.capabilityDefs = def.capabilities;
    this.composioClient = composioClient;
  }

  async initialize(config: ToolProviderConfig): Promise<void> {
    this.entityId = config.tenantId;
  }

  getCapabilities(): ToolCapability[] {
    return this.capabilityDefs.map((def) => ({
      id: def.id,
      name: def.name,
      description: def.description,
      inputSchema: def.inputSchema,
      outputSchema: def.outputSchema,
      costTier: def.costTier,
      approvalRequirement: def.approvalRequirement,
    }));
  }

  async execute(action: ToolAction): Promise<ToolResult> {
    const startTime = Date.now();
    const capDef = this.capabilityDefs.find((c) => c.id === action.capabilityId);
    if (!capDef) {
      return {
        success: false,
        data: null,
        error: `Unknown capability: ${action.capabilityId}`,
        mode: 'api',
        durationMs: Date.now() - startTime,
      };
    }

    const result = await this.composioClient.executeAction({
      appName: this.composioAppName,
      actionName: capDef.composioActionName,
      params: action.input,
      entityId: this.entityId,
    });

    return {
      success: result.success,
      data: result.data,
      error: result.error,
      mode: 'api',
      durationMs: Date.now() - startTime,
    };
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    try {
      const accounts = await this.composioClient.getConnectedAccounts(this.entityId);
      const isConnected = accounts.some(
        (a) => a.appName === this.composioAppName && a.status === 'active',
      );
      return {
        healthy: isConnected,
        latencyMs: Date.now() - startTime,
        message: isConnected ? undefined : `${this.composioAppName} not connected`,
      };
    } catch {
      return {
        healthy: false,
        latencyMs: Date.now() - startTime,
        message: 'Composio health check failed',
      };
    }
  }
}
