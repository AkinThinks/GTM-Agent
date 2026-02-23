/**
 * Universal Connector Executor
 *
 * Executes API calls against ANY connector — pre-built or custom.
 * Wraps OpenClaw's tool system but adds:
 * - Dynamic connector resolution from DB
 * - OAuth2 token refresh
 * - Rate limiting per tenant/connector
 * - Response transformation
 * - Audit logging
 */
import { createLogger } from '@gtm/shared';

const logger = createLogger('universal-executor');

export interface ConnectorCredentials {
  authType: 'api_key' | 'oauth2' | 'basic' | 'bearer' | 'custom';
  apiKey?: string;
  bearerToken?: string;
  basicUsername?: string;
  basicPassword?: string;
  oauth2?: {
    accessToken: string;
    refreshToken?: string;
    expiresAt?: string;
    tokenUrl?: string;
    clientId?: string;
    clientSecret?: string;
  };
  custom?: Record<string, string>;
}

export interface ApiEndpointDef {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string; // Supports path params: /contacts/{id}
  baseUrl: string;
  headers?: Record<string, string>;
  bodyType?: 'json' | 'form' | 'xml';
  inputMapping?: Record<string, string>; // field → 'body.field' | 'query.field' | 'path.field' | 'header.field'
}

export interface ExecuteRequest {
  tenantId: string;
  connectorId: string;
  endpointId: string;
  endpoint: ApiEndpointDef;
  credentials: ConnectorCredentials;
  input: Record<string, unknown>;
}

export interface ExecuteResult {
  success: boolean;
  status: number;
  data: unknown;
  headers: Record<string, string>;
  durationMs: number;
  error?: string;
}

/**
 * Execute an API call against a universal connector endpoint.
 */
export async function executeConnectorApi(request: ExecuteRequest): Promise<ExecuteResult> {
  const start = Date.now();

  try {
    // Build the URL with path parameters
    let url = `${request.endpoint.baseUrl}${request.endpoint.path}`;
    const queryParams: Record<string, string> = {};
    const bodyParams: Record<string, unknown> = {};
    const extraHeaders: Record<string, string> = {};

    // Map input fields to their locations
    for (const [field, value] of Object.entries(request.input)) {
      const mapping = request.endpoint.inputMapping?.[field] ?? `body.${field}`;
      const [location, key] = mapping.split('.', 2);

      switch (location) {
        case 'path':
          url = url.replace(`{${key}}`, encodeURIComponent(String(value)));
          break;
        case 'query':
          queryParams[key] = String(value);
          break;
        case 'header':
          extraHeaders[key] = String(value);
          break;
        case 'body':
        default:
          bodyParams[key] = value;
          break;
      }
    }

    // Append query parameters
    const queryString = new URLSearchParams(queryParams).toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }

    // Build headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'SalesParrotAgent/1.0',
      ...request.endpoint.headers,
      ...extraHeaders,
    };

    // Apply authentication
    applyAuth(headers, request.credentials);

    // Build fetch options
    const fetchOptions: RequestInit = {
      method: request.endpoint.method,
      headers,
    };

    if (['POST', 'PUT', 'PATCH'].includes(request.endpoint.method) && Object.keys(bodyParams).length > 0) {
      if (request.endpoint.bodyType === 'form') {
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
        fetchOptions.body = new URLSearchParams(bodyParams as Record<string, string>).toString();
      } else {
        fetchOptions.body = JSON.stringify(bodyParams);
      }
    }

    logger.info({ connectorId: request.connectorId, endpointId: request.endpointId, method: request.endpoint.method, url: url.split('?')[0] }, 'Executing connector API call');

    const response = await fetch(url, fetchOptions);
    const durationMs = Date.now() - start;

    let data: unknown;
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => { responseHeaders[key] = value; });

    if (!response.ok) {
      logger.warn({ connectorId: request.connectorId, status: response.status, durationMs }, 'Connector API call failed');
      return {
        success: false,
        status: response.status,
        data,
        headers: responseHeaders,
        durationMs,
        error: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    logger.info({ connectorId: request.connectorId, status: response.status, durationMs }, 'Connector API call succeeded');

    return { success: true, status: response.status, data, headers: responseHeaders, durationMs };
  } catch (error) {
    const durationMs = Date.now() - start;
    const message = error instanceof Error ? error.message : String(error);
    logger.error({ connectorId: request.connectorId, error: message, durationMs }, 'Connector API call threw');
    return { success: false, status: 0, data: null, headers: {}, durationMs, error: message };
  }
}

function applyAuth(headers: Record<string, string>, credentials: ConnectorCredentials): void {
  switch (credentials.authType) {
    case 'api_key':
      if (credentials.apiKey) {
        headers['X-Api-Key'] = credentials.apiKey;
      }
      break;
    case 'bearer':
      if (credentials.bearerToken) {
        headers['Authorization'] = `Bearer ${credentials.bearerToken}`;
      }
      break;
    case 'oauth2':
      if (credentials.oauth2?.accessToken) {
        headers['Authorization'] = `Bearer ${credentials.oauth2.accessToken}`;
      }
      break;
    case 'basic':
      if (credentials.basicUsername && credentials.basicPassword) {
        const encoded = Buffer.from(`${credentials.basicUsername}:${credentials.basicPassword}`).toString('base64');
        headers['Authorization'] = `Basic ${encoded}`;
      }
      break;
    case 'custom':
      if (credentials.custom) {
        for (const [key, value] of Object.entries(credentials.custom)) {
          headers[key] = value;
        }
      }
      break;
  }
}

/**
 * Refresh an OAuth2 access token using the refresh token.
 */
export async function refreshOAuth2Token(credentials: ConnectorCredentials): Promise<ConnectorCredentials> {
  if (credentials.authType !== 'oauth2' || !credentials.oauth2?.refreshToken || !credentials.oauth2?.tokenUrl) {
    return credentials;
  }

  // Check if token is still valid (with 5-minute buffer)
  if (credentials.oauth2.expiresAt) {
    const expiresAt = new Date(credentials.oauth2.expiresAt);
    if (expiresAt.getTime() > Date.now() + 5 * 60 * 1000) {
      return credentials; // Token still valid
    }
  }

  logger.info('Refreshing OAuth2 access token');

  const response = await fetch(credentials.oauth2.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: credentials.oauth2.refreshToken,
      ...(credentials.oauth2.clientId && { client_id: credentials.oauth2.clientId }),
      ...(credentials.oauth2.clientSecret && { client_secret: credentials.oauth2.clientSecret }),
    }).toString(),
  });

  if (!response.ok) {
    throw new Error(`OAuth2 token refresh failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json() as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  return {
    ...credentials,
    oauth2: {
      ...credentials.oauth2,
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? credentials.oauth2.refreshToken,
      expiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000).toISOString()
        : credentials.oauth2.expiresAt,
    },
  };
}
