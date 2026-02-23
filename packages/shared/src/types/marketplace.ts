export type MarketplaceCategory =
  | 'crm'
  | 'enrichment'
  | 'email'
  | 'linkedin'
  | 'analytics'
  | 'content'
  | 'scheduling'
  | 'communication'
  | 'project_management'
  | 'other';

export type PricingTier = 'free' | 'freemium' | 'paid' | 'enterprise';

export type CompatibilityScore = 1 | 2 | 3 | 4 | 5;

export interface MarketplaceListing {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: MarketplaceCategory;
  pricingTier: PricingTier;
  pricingDetails: string | null;
  websiteUrl: string;
  logoUrl: string | null;
  affiliateUrl: string | null;
  compatibilityScore: CompatibilityScore;
  compatibilityNotes: string | null;
  linkedSkillId: string | null;
  isActive: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketplaceReview {
  id: string;
  tenantId: string;
  listingId: string;
  rating: number;
  reviewText: string;
  reviewType: 'compatibility' | 'setup' | 'value';
  createdAt: Date;
  updatedAt: Date;
}

export type RecommendationOutcome = 'accepted' | 'dismissed' | 'pending';

export interface MarketplaceRecommendation {
  id: string;
  tenantId: string;
  listingId: string;
  trigger: string;
  triggerDetails: string | null;
  alternatives: Array<{ listingId: string; name: string; score: number }>;
  outcome: RecommendationOutcome;
  createdAt: Date;
}

export type SetupSessionStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface SetupSession {
  id: string;
  tenantId: string;
  listingId: string;
  browserSessionId: string | null;
  status: SetupSessionStatus;
  stepsCompleted: Array<{ step: string; completedAt: string }>;
  startedAt: Date;
  completedAt: Date | null;
}

export const MARKETPLACE_CATEGORIES: { value: MarketplaceCategory; label: string }[] = [
  { value: 'crm', label: 'CRM' },
  { value: 'enrichment', label: 'Enrichment' },
  { value: 'email', label: 'Email' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'content', label: 'Content' },
  { value: 'scheduling', label: 'Scheduling' },
  { value: 'communication', label: 'Communication' },
  { value: 'project_management', label: 'Project Management' },
  { value: 'other', label: 'Other' },
];
