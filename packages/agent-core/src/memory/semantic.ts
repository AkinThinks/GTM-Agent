import { createLogger } from '@gtm/shared';
import { withTenantDb, embeddings } from '@gtm/db';
import { eq, sql, desc } from 'drizzle-orm';

const logger = createLogger('semantic-memory');

export interface SemanticEntry {
  content: string;
  embedding: number[];
  sourceType: string;
  sourceId: string;
  metadata?: Record<string, unknown>;
}

export interface SemanticSearchResult {
  content: string;
  sourceType: string;
  sourceId: string;
  metadata: Record<string, unknown>;
  similarity: number;
}

export async function storeEmbedding(
  tenantId: string,
  entry: SemanticEntry,
): Promise<void> {
  await withTenantDb(tenantId, async (db) => {
    await db.insert(embeddings).values({
      tenantId,
      content: entry.content,
      embedding: entry.embedding,
      sourceType: entry.sourceType,
      sourceId: entry.sourceId,
      metadata: entry.metadata ?? {},
    });
  });
  logger.debug({ tenantId, sourceType: entry.sourceType }, 'Stored embedding');
}

export async function searchSimilar(
  tenantId: string,
  queryEmbedding: number[],
  options: { limit?: number; sourceType?: string; minSimilarity?: number } = {},
): Promise<SemanticSearchResult[]> {
  const { limit = 10, sourceType, minSimilarity = 0.7 } = options;

  const results = await withTenantDb(tenantId, async (db) => {
    const embeddingStr = `[${queryEmbedding.join(',')}]`;
    const similarityExpr = sql`1 - (${embeddings.embedding} <=> ${embeddingStr}::vector)`;

    let query = db
      .select({
        content: embeddings.content,
        sourceType: embeddings.sourceType,
        sourceId: embeddings.sourceId,
        metadata: embeddings.metadata,
        similarity: similarityExpr,
      })
      .from(embeddings)
      .where(eq(embeddings.tenantId, tenantId))
      .$dynamic();

    if (sourceType) {
      query = query.where(eq(embeddings.sourceType, sourceType));
    }

    return query
      .orderBy(desc(similarityExpr))
      .limit(limit);
  });

  return (results as Array<{
    content: string;
    sourceType: string;
    sourceId: string;
    metadata: unknown;
    similarity: unknown;
  }>)
    .filter((r) => Number(r.similarity) >= minSimilarity)
    .map((r) => ({
      content: r.content,
      sourceType: r.sourceType,
      sourceId: r.sourceId,
      metadata: r.metadata as Record<string, unknown>,
      similarity: Number(r.similarity),
    }));
}
