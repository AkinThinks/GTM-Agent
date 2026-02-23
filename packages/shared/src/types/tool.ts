import type { z } from 'zod';

export type ToolMode = 'api' | 'browser' | 'built-in';
export type ToolCategory =
  | 'crm'
  | 'enrichment'
  | 'email'
  | 'ads'
  | 'analytics'
  | 'social'
  | 'content'
  | 'scheduling'
  | 'chat'
  | 'intent'
  | 'seo'
  | 'browser';

export type CostTier = 'free' | 'low' | 'medium' | 'high';
export type ApprovalRequirement = 'none' | 'optional' | 'required';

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

export interface ToolProviderConfig {
  tenantId: string;
  credentials: Record<string, string>;
  settings?: Record<string, unknown>;
}

export interface HealthCheckResult {
  healthy: boolean;
  latencyMs: number;
  message?: string;
}
