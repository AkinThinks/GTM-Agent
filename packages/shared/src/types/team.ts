/* ─── Team & Permission Types ─── */

export type TeamRole = 'owner' | 'admin' | 'manager' | 'operator' | 'viewer';

export interface TeamPermissions {
  // Agent capabilities
  canRunAgent: boolean;
  canViewRuns: boolean;
  canApproveActions: boolean;
  canCancelRuns: boolean;

  // Integration management
  canManageConnectors: boolean;
  canViewConnectors: boolean;
  canManageWebhooks: boolean;
  canManageCustomTools: boolean;

  // Campaign & playbook management
  canManageCampaigns: boolean;
  canRunCampaigns: boolean;
  canManagePlaybooks: boolean;
  canRunPlaybooks: boolean;

  // Contact management
  canViewContacts: boolean;
  canEditContacts: boolean;
  canExportContacts: boolean;
  canDeleteContacts: boolean;

  // Workspace admin
  canManageTeam: boolean;
  canManageBilling: boolean;
  canManageSettings: boolean;
  canViewAuditLog: boolean;
  canManageApiKeys: boolean;

  // Browser & sandbox
  canUseBrowser: boolean;
  canManageBrowserSessions: boolean;
}

/** Default permissions per role */
export const DEFAULT_ROLE_PERMISSIONS: Record<TeamRole, TeamPermissions> = {
  owner: {
    canRunAgent: true, canViewRuns: true, canApproveActions: true, canCancelRuns: true,
    canManageConnectors: true, canViewConnectors: true, canManageWebhooks: true, canManageCustomTools: true,
    canManageCampaigns: true, canRunCampaigns: true, canManagePlaybooks: true, canRunPlaybooks: true,
    canViewContacts: true, canEditContacts: true, canExportContacts: true, canDeleteContacts: true,
    canManageTeam: true, canManageBilling: true, canManageSettings: true, canViewAuditLog: true, canManageApiKeys: true,
    canUseBrowser: true, canManageBrowserSessions: true,
  },
  admin: {
    canRunAgent: true, canViewRuns: true, canApproveActions: true, canCancelRuns: true,
    canManageConnectors: true, canViewConnectors: true, canManageWebhooks: true, canManageCustomTools: true,
    canManageCampaigns: true, canRunCampaigns: true, canManagePlaybooks: true, canRunPlaybooks: true,
    canViewContacts: true, canEditContacts: true, canExportContacts: true, canDeleteContacts: true,
    canManageTeam: true, canManageBilling: false, canManageSettings: true, canViewAuditLog: true, canManageApiKeys: true,
    canUseBrowser: true, canManageBrowserSessions: true,
  },
  manager: {
    canRunAgent: true, canViewRuns: true, canApproveActions: true, canCancelRuns: true,
    canManageConnectors: false, canViewConnectors: true, canManageWebhooks: false, canManageCustomTools: false,
    canManageCampaigns: true, canRunCampaigns: true, canManagePlaybooks: true, canRunPlaybooks: true,
    canViewContacts: true, canEditContacts: true, canExportContacts: true, canDeleteContacts: false,
    canManageTeam: false, canManageBilling: false, canManageSettings: false, canViewAuditLog: true, canManageApiKeys: false,
    canUseBrowser: true, canManageBrowserSessions: false,
  },
  operator: {
    canRunAgent: true, canViewRuns: true, canApproveActions: false, canCancelRuns: false,
    canManageConnectors: false, canViewConnectors: true, canManageWebhooks: false, canManageCustomTools: false,
    canManageCampaigns: false, canRunCampaigns: true, canManagePlaybooks: false, canRunPlaybooks: true,
    canViewContacts: true, canEditContacts: false, canExportContacts: false, canDeleteContacts: false,
    canManageTeam: false, canManageBilling: false, canManageSettings: false, canViewAuditLog: false, canManageApiKeys: false,
    canUseBrowser: true, canManageBrowserSessions: false,
  },
  viewer: {
    canRunAgent: false, canViewRuns: true, canApproveActions: false, canCancelRuns: false,
    canManageConnectors: false, canViewConnectors: true, canManageWebhooks: false, canManageCustomTools: false,
    canManageCampaigns: false, canRunCampaigns: false, canManagePlaybooks: false, canRunPlaybooks: false,
    canViewContacts: true, canEditContacts: false, canExportContacts: false, canDeleteContacts: false,
    canManageTeam: false, canManageBilling: false, canManageSettings: false, canViewAuditLog: false, canManageApiKeys: false,
    canUseBrowser: false, canManageBrowserSessions: false,
  },
};

export interface TeamInvite {
  id: string;
  tenantId: string;
  invitedByUserId: string;
  email: string;
  role: TeamRole;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expiresAt: Date;
  acceptedAt: Date | null;
  createdAt: Date;
}

export interface ApiKey {
  id: string;
  tenantId: string;
  createdByUserId: string;
  name: string;
  keyPrefix: string; // sp_live_xxxx... (visible portion)
  scopes: string[];
  role: TeamRole;
  isActive: boolean;
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  createdAt: Date;
  revokedAt: Date | null;
}

/** Available API scopes */
export const API_SCOPES = [
  'agent:run',
  'agent:read',
  'contacts:read',
  'contacts:write',
  'contacts:delete',
  'campaigns:read',
  'campaigns:write',
  'playbooks:read',
  'playbooks:write',
  'connectors:read',
  'connectors:write',
  'webhooks:read',
  'webhooks:write',
  'analytics:read',
  'custom_tools:read',
  'custom_tools:write',
  'browser:use',
] as const;

export type ApiScope = (typeof API_SCOPES)[number];

export type AuditActorType = 'user' | 'agent' | 'api_key' | 'webhook' | 'system';

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  actorType: AuditActorType;
  actorId: string | null;
  actorName: string | null;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  resourceName: string | null;
  description: string | null;
  metadata: Record<string, unknown> | null;
  channel: string | null;
  createdAt: Date;
}
