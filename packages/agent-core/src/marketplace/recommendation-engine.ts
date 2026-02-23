import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq, and, gte } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';

const logger = createLogger('recommendation-engine');

interface ToolAlternative {
  listingId: string;
  name: string;
  slug: string;
  compatibilityScore: number;
  pricingTier: string;
}

/**
 * Get marketplace alternatives for a tool that's hitting usage limits.
 */
export async function getToolAlternatives(
  tenantId: string,
  toolName: string,
  category: string,
): Promise<ToolAlternative[]> {
  const db = getDb();

  // Find listings in the same category with good compatibility
  const listings = await db
    .select({
      id: schema.marketplaceListings.id,
      name: schema.marketplaceListings.name,
      slug: schema.marketplaceListings.slug,
      compatibilityScore: schema.marketplaceListings.compatibilityScore,
      pricingTier: schema.marketplaceListings.pricingTier,
    })
    .from(schema.marketplaceListings)
    .where(
      and(
        eq(schema.marketplaceListings.category, category),
        eq(schema.marketplaceListings.isActive, true),
        gte(schema.marketplaceListings.compatibilityScore, 3),
      ),
    )
    .orderBy(schema.marketplaceListings.compatibilityScore)
    .limit(5);

  return listings.map((l) => ({
    listingId: l.id,
    name: l.name,
    slug: l.slug,
    compatibilityScore: l.compatibilityScore,
    pricingTier: l.pricingTier,
  }));
}

/**
 * Create a marketplace recommendation record when a tool hits its threshold.
 */
export async function createRecommendation(
  tenantId: string,
  toolName: string,
  trigger: string,
  alternatives: ToolAlternative[],
): Promise<void> {
  if (alternatives.length === 0) return;

  const db = getDb();

  await db.insert(schema.marketplaceRecommendations).values({
    tenantId,
    listingId: alternatives[0].listingId,
    trigger,
    alternatives: alternatives.map((a) => ({
      name: a.name,
      slug: a.slug,
      score: a.compatibilityScore,
      pricing: a.pricingTier,
    })),
    outcome: 'pending',
  });

  logger.info({ tenantId, toolName, alternativeCount: alternatives.length }, 'Recommendation created');
}
