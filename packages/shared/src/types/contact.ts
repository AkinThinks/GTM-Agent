export interface Contact {
  id: string;
  tenantId: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  title: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  website: string | null;
  industry: string | null;
  companySize: string | null;
  location: string | null;
  leadScore: number;
  enrichmentData: EnrichmentData | null;
  externalIds: Record<string, string>;
  tags: string[];
  customFields: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnrichmentData {
  source: string;
  enrichedAt: Date;
  data: Record<string, unknown>;
}

export interface Company {
  id: string;
  tenantId: string;
  name: string;
  domain: string | null;
  industry: string | null;
  size: string | null;
  revenue: string | null;
  location: string | null;
  description: string | null;
  linkedinUrl: string | null;
  funding: string | null;
  technologies: string[];
  externalIds: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}
