export type SkillCategory = 'outbound' | 'inbound' | 'content' | 'intelligence' | 'operations';

export type SkillCreator = 'official' | 'community' | 'custom';

export interface Skill {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: SkillCategory;
  creator: SkillCreator;
  creatorTenantId: string | null;
  version: number;
  openclawToolName: string;
  config: Record<string, unknown>;
  isPublished: boolean;
  installCount: number;
  averageRating: number | null;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SkillInstallation {
  id: string;
  tenantId: string;
  skillId: string;
  config: Record<string, unknown>;
  isActive: boolean;
  installedAt: Date;
  updatedAt: Date;
}

export interface SkillReview {
  id: string;
  tenantId: string;
  skillId: string;
  rating: number;
  reviewText: string;
  createdAt: Date;
}

export const SKILL_CATEGORIES: { value: SkillCategory; label: string; description: string }[] = [
  { value: 'outbound', label: 'Outbound', description: 'Prospecting, cold outreach, sequences' },
  { value: 'inbound', label: 'Inbound', description: 'Lead capture, qualification, response' },
  { value: 'content', label: 'Content', description: 'Writing, repurposing, scheduling' },
  { value: 'intelligence', label: 'Intelligence', description: 'Research, enrichment, signals' },
  { value: 'operations', label: 'Operations', description: 'CRM hygiene, reporting, automation' },
];
