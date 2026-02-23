import type { PlanTier } from './billing.js';

export interface Tenant {
  id: string;
  name: string;
  clerkOrgId: string;
  plan: PlanTier;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  settings: TenantSettings;
  featureFlags: Record<string, boolean>;
  createdAt: Date;
  updatedAt: Date;
}

export interface TenantSettings {
  defaultApprovalMode: ApprovalMode;
  maxMonthlyAgentRuns: number;
  allowedToolCategories: string[];
  timezone: string;
  notificationEmail: string | null;
}

export type ApprovalMode = 'always' | 'high-risk-only' | 'never';

export interface User {
  id: string;
  tenantId: string;
  clerkUserId: string;
  email: string;
  name: string;
  role: UserRole;
  slackUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 'owner' | 'admin' | 'member' | 'viewer';
