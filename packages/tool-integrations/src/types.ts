import type { z } from 'zod';
import type { ToolMode, ToolCategory, CostTier, ApprovalRequirement } from '@gtm/shared';

export interface ToolProvider {
  id: string;
  name: string;
  category: ToolCategory;
  supportedModes: ToolMode[];

  initialize(config: ToolProviderConfig): Promise<void>;
  getCapabilities(): ToolCapability[];
  execute(action: ToolAction): Promise<ToolResult>;
  healthCheck(): Promise<HealthCheckResult>;
}

export interface ToolProviderConfig {
  tenantId: string;
  credentials: Record<string, string>;
  settings?: Record<string, unknown>;
}

export interface ToolCapability {
  id: string;
  name: string;
  description: string;
  inputSchema: z.ZodType;
  outputSchema: z.ZodType;
  costTier: CostTier;
  approvalRequirement: ApprovalRequirement;
  rateLimit?: { maxPerMinute: number; maxPerHour: number };
}

export interface ToolAction {
  toolId: string;
  capabilityId: string;
  input: Record<string, unknown>;
  preferredMode?: ToolMode;
  tenantId: string;
}

export interface ToolResult {
  success: boolean;
  data: unknown;
  error?: string;
  mode: ToolMode;
  durationMs: number;
  metadata?: Record<string, unknown>;
}

export interface HealthCheckResult {
  healthy: boolean;
  latencyMs: number;
  message?: string;
}

export interface ToolRouteDecision {
  toolId: string;
  capabilityId: string;
  mode: ToolMode;
  provider: ToolProvider;
}
