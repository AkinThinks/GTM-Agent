export type IntegrationStatus = 'connected' | 'disconnected' | 'error' | 'pending';

export interface Integration {
  id: string;
  tenantId: string;
  providerId: string;
  status: IntegrationStatus;
  credentials: EncryptedCredentials;
  config: Record<string, unknown>;
  lastHealthCheck: Date | null;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface EncryptedCredentials {
  encrypted: string;
  iv: string;
  tag: string;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  scope: string;
}
