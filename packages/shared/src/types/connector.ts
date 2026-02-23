/* ─── Universal Connector Types ─── */

export type ConnectorCategory =
  | 'crm'
  | 'enrichment'
  | 'email'
  | 'ads'
  | 'social'
  | 'analytics'
  | 'seo'
  | 'content'
  | 'scheduling'
  | 'chat'
  | 'intent'
  | 'browser'
  | 'automation'
  | 'storage'
  | 'payments'
  | 'custom';

export type ConnectorAuthType =
  | 'api_key'
  | 'oauth2'
  | 'basic'
  | 'bearer'
  | 'webhook'
  | 'none'
  | 'custom';

export type ConnectorStatus = 'pending' | 'connected' | 'error' | 'disabled' | 'expired';

export interface ConnectorCapability {
  id: string;
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  costTier: 'free' | 'low' | 'medium' | 'high';
  approvalRequired: boolean;
  rateLimits?: { maxPerMinute: number; maxPerHour: number };
}

export interface ConnectorOAuthConfig {
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  pkce?: boolean;
}

export interface ConnectorApiConfig {
  baseUrl: string;
  defaultHeaders?: Record<string, string>;
  endpoints: Array<{
    id: string;
    name: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    inputMapping?: Record<string, string>;
    outputMapping?: Record<string, string>;
    bodyType?: 'json' | 'form' | 'xml';
  }>;
}

export interface ConnectorCatalogEntry {
  id: string;
  name: string;
  description: string | null;
  category: ConnectorCategory;
  subcategory: string | null;
  authType: ConnectorAuthType;
  capabilities: ConnectorCapability[];
  apiConfig: ConnectorApiConfig | null;
  logoUrl: string | null;
  docsUrl: string | null;
  websiteUrl: string | null;
  isBuiltIn: boolean;
  isPublic: boolean;
  popularity: number;
}

export interface TenantConnector {
  id: string;
  tenantId: string;
  connectorId: string;
  displayName: string | null;
  status: ConnectorStatus;
  config: Record<string, unknown> | null;
  lastHealthCheck: Date | null;
  lastError: string | null;
  totalApiCalls: number;
  lastUsedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  // Joined from catalog
  connector?: ConnectorCatalogEntry;
}

/** Pre-seeded connector definitions for the marketplace */
export const BUILT_IN_CONNECTORS: Array<{
  id: string;
  name: string;
  category: ConnectorCategory;
  subcategory?: string;
  authType: ConnectorAuthType;
  description: string;
  logoEmoji: string;
}> = [
  // CRM
  { id: 'hubspot', name: 'HubSpot', category: 'crm', authType: 'bearer', description: 'CRM, marketing, and sales platform', logoEmoji: '🟠' },
  { id: 'salesforce', name: 'Salesforce', category: 'crm', authType: 'oauth2', description: 'Enterprise CRM and cloud platform', logoEmoji: '☁️' },
  { id: 'pipedrive', name: 'Pipedrive', category: 'crm', authType: 'api_key', description: 'Sales-focused CRM for small teams', logoEmoji: '🟢' },
  { id: 'close', name: 'Close', category: 'crm', authType: 'api_key', description: 'CRM built for inside sales teams', logoEmoji: '📞' },
  { id: 'copper', name: 'Copper', category: 'crm', authType: 'api_key', description: 'CRM for Google Workspace users', logoEmoji: '🔶' },

  // Enrichment
  { id: 'apollo', name: 'Apollo.io', category: 'enrichment', authType: 'api_key', description: 'B2B contact data and outreach platform', logoEmoji: '🚀' },
  { id: 'clearbit', name: 'Clearbit', category: 'enrichment', authType: 'api_key', description: 'Company and contact enrichment API', logoEmoji: '🔍' },
  { id: 'zoominfo', name: 'ZoomInfo', category: 'enrichment', authType: 'api_key', description: 'B2B intelligence platform', logoEmoji: '🔎' },
  { id: 'lusha', name: 'Lusha', category: 'enrichment', authType: 'api_key', description: 'B2B contact enrichment platform', logoEmoji: '👤' },
  { id: 'clay', name: 'Clay', category: 'enrichment', authType: 'api_key', description: 'Data enrichment and outreach workspace', logoEmoji: '🧱' },

  // Email
  { id: 'sendgrid', name: 'SendGrid', category: 'email', authType: 'api_key', description: 'Transactional and marketing email', logoEmoji: '📧' },
  { id: 'mailgun', name: 'Mailgun', category: 'email', authType: 'api_key', description: 'Email API for developers', logoEmoji: '📬' },
  { id: 'postmark', name: 'Postmark', category: 'email', authType: 'api_key', description: 'Fast transactional email delivery', logoEmoji: '✉️' },
  { id: 'resend', name: 'Resend', category: 'email', authType: 'api_key', description: 'Email API for developers', logoEmoji: '📨' },
  { id: 'instantly', name: 'Instantly', category: 'email', authType: 'api_key', description: 'Cold email outreach at scale', logoEmoji: '⚡' },
  { id: 'smartlead', name: 'Smartlead', category: 'email', authType: 'api_key', description: 'Cold email infrastructure', logoEmoji: '🧠' },

  // Ads
  { id: 'google_ads', name: 'Google Ads', category: 'ads', authType: 'oauth2', description: 'Search and display advertising', logoEmoji: '🔴' },
  { id: 'facebook_ads', name: 'Meta Ads', category: 'ads', authType: 'oauth2', description: 'Facebook and Instagram advertising', logoEmoji: '🔵' },
  { id: 'linkedin_ads', name: 'LinkedIn Ads', category: 'ads', authType: 'oauth2', description: 'B2B advertising on LinkedIn', logoEmoji: '💼' },

  // Social
  { id: 'linkedin', name: 'LinkedIn', category: 'social', authType: 'oauth2', description: 'Professional networking and outreach', logoEmoji: '🔗' },
  { id: 'twitter', name: 'X (Twitter)', category: 'social', authType: 'oauth2', description: 'Social media engagement', logoEmoji: '🐦' },

  // Analytics
  { id: 'google_analytics', name: 'Google Analytics', category: 'analytics', authType: 'oauth2', description: 'Website traffic analytics', logoEmoji: '📊' },
  { id: 'mixpanel', name: 'Mixpanel', category: 'analytics', authType: 'api_key', description: 'Product analytics platform', logoEmoji: '📈' },
  { id: 'amplitude', name: 'Amplitude', category: 'analytics', authType: 'api_key', description: 'Product intelligence platform', logoEmoji: '📉' },

  // SEO / Content
  { id: 'semrush', name: 'Semrush', category: 'seo', authType: 'api_key', description: 'SEO, content marketing, and competitor research', logoEmoji: '🔑' },
  { id: 'ahrefs', name: 'Ahrefs', category: 'seo', authType: 'api_key', description: 'SEO tools and backlink analysis', logoEmoji: '🔗' },

  // Automation
  { id: 'zapier', name: 'Zapier', category: 'automation', authType: 'api_key', description: 'Connect 6,000+ apps with no-code workflows', logoEmoji: '⚡' },
  { id: 'make', name: 'Make (Integromat)', category: 'automation', authType: 'api_key', description: 'Visual automation platform', logoEmoji: '🔧' },
  { id: 'n8n', name: 'n8n', category: 'automation', authType: 'api_key', description: 'Self-hosted workflow automation', logoEmoji: '🔄' },

  // Chat / Messaging (on top of OpenClaw channels)
  { id: 'intercom', name: 'Intercom', category: 'chat', authType: 'bearer', description: 'Customer messaging and support', logoEmoji: '💬' },
  { id: 'drift', name: 'Drift', category: 'chat', authType: 'oauth2', description: 'Revenue acceleration platform', logoEmoji: '🗨️' },

  // Scheduling
  { id: 'calendly', name: 'Calendly', category: 'scheduling', authType: 'oauth2', description: 'Meeting scheduling automation', logoEmoji: '📅' },
  { id: 'cal_com', name: 'Cal.com', category: 'scheduling', authType: 'api_key', description: 'Open-source scheduling infrastructure', logoEmoji: '🗓️' },

  // Intent / Signals
  { id: 'bombora', name: 'Bombora', category: 'intent', authType: 'api_key', description: 'B2B intent data for targeting', logoEmoji: '🎯' },
  { id: 'g2', name: 'G2', category: 'intent', authType: 'api_key', description: 'Software buyer intent signals', logoEmoji: '⭐' },

  // Payments
  { id: 'stripe', name: 'Stripe', category: 'payments', authType: 'api_key', description: 'Payment processing and billing', logoEmoji: '💳' },

  // Storage
  { id: 'google_sheets', name: 'Google Sheets', category: 'storage', authType: 'oauth2', description: 'Spreadsheet data source and sync', logoEmoji: '📗' },
  { id: 'airtable', name: 'Airtable', category: 'storage', authType: 'bearer', description: 'Spreadsheet-database hybrid', logoEmoji: '📋' },
  { id: 'notion', name: 'Notion', category: 'storage', authType: 'bearer', description: 'All-in-one workspace', logoEmoji: '📝' },
];
