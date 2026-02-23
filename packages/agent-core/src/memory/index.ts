import { createLogger } from '@gtm/shared';
import { storeEmbedding, searchSimilar } from './semantic.js';
import type { SemanticSearchResult } from './semantic.js';
import { getEmbeddingProvider } from './embeddings.js';

const logger = createLogger('memory');

/**
 * Store content with auto-generated embedding.
 */
export async function memorize(
  tenantId: string,
  content: string,
  sourceType: string,
  sourceId: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  const provider = getEmbeddingProvider();
  const embedding = await provider.generateEmbedding(content);

  await storeEmbedding(tenantId, {
    content,
    embedding,
    sourceType,
    sourceId,
    metadata,
  });

  logger.debug({ tenantId, sourceType, sourceId }, 'Memorized content with embedding');
}

/**
 * Search semantic memory by natural language query.
 */
export async function recall(
  tenantId: string,
  query: string,
  options?: { limit?: number; sourceType?: string; minSimilarity?: number },
): Promise<SemanticSearchResult[]> {
  const provider = getEmbeddingProvider();
  const queryEmbedding = await provider.generateEmbedding(query);

  return searchSimilar(tenantId, queryEmbedding, options);
}

/**
 * Format semantic search results as context for the LLM planner.
 */
export function formatMemoryContext(results: SemanticSearchResult[]): string {
  if (results.length === 0) return '';

  const lines = results.map(
    (r, i) =>
      `[Memory ${i + 1}] (${r.sourceType}, similarity: ${r.similarity.toFixed(2)})\n${r.content}`,
  );

  return `Relevant context from memory:\n${lines.join('\n\n')}`;
}

/**
 * Store multiple items as embeddings in batch.
 */
export async function memorizeBatch(
  tenantId: string,
  items: Array<{ content: string; sourceType: string; sourceId: string; metadata?: Record<string, unknown> }>,
): Promise<void> {
  const provider = getEmbeddingProvider();
  const texts = items.map((item) => item.content);
  const embeddings = await provider.generateEmbeddings(texts);

  for (let i = 0; i < items.length; i++) {
    await storeEmbedding(tenantId, {
      content: items[i].content,
      embedding: embeddings[i],
      sourceType: items[i].sourceType,
      sourceId: items[i].sourceId,
      metadata: items[i].metadata,
    });
  }

  logger.info({ tenantId, count: items.length }, 'Batch memorized content');
}
