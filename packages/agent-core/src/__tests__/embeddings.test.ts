import { describe, it, expect, beforeEach } from 'vitest';
import {
  HashEmbeddingProvider,
  setEmbeddingProvider,
  resetEmbeddingProvider,
  getEmbeddingProvider,
} from '../memory/embeddings.js';
import { formatMemoryContext } from '../memory/index.js';
import type { SemanticSearchResult } from '../memory/semantic.js';

describe('HashEmbeddingProvider', () => {
  const provider = new HashEmbeddingProvider(128);

  it('generates embeddings with correct dimensions', async () => {
    const embedding = await provider.generateEmbedding('Hello world');
    expect(embedding).toHaveLength(128);
  });

  it('produces normalized vectors', async () => {
    const embedding = await provider.generateEmbedding('Test text');
    const magnitude = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
    expect(magnitude).toBeCloseTo(1.0, 4);
  });

  it('produces deterministic embeddings', async () => {
    const e1 = await provider.generateEmbedding('Same text');
    const e2 = await provider.generateEmbedding('Same text');
    expect(e1).toEqual(e2);
  });

  it('produces different embeddings for different texts', async () => {
    const e1 = await provider.generateEmbedding('Text A');
    const e2 = await provider.generateEmbedding('Text B');
    expect(e1).not.toEqual(e2);
  });

  it('batch generates embeddings', async () => {
    const results = await provider.generateEmbeddings(['One', 'Two', 'Three']);
    expect(results).toHaveLength(3);
    results.forEach((r) => expect(r).toHaveLength(128));
  });
});

describe('Embedding Provider Management', () => {
  beforeEach(() => {
    resetEmbeddingProvider();
  });

  it('defaults to HashEmbeddingProvider when no API key', () => {
    const provider = getEmbeddingProvider();
    expect(provider).toBeInstanceOf(HashEmbeddingProvider);
  });

  it('allows setting a custom provider', () => {
    const custom = new HashEmbeddingProvider(64);
    setEmbeddingProvider(custom);
    expect(getEmbeddingProvider().dimensions).toBe(64);
  });
});

describe('formatMemoryContext', () => {
  it('returns empty string for no results', () => {
    expect(formatMemoryContext([])).toBe('');
  });

  it('formats results with source type and similarity', () => {
    const results: SemanticSearchResult[] = [
      {
        content: 'Acme Corp is a B2B SaaS company',
        sourceType: 'contact_enrichment',
        sourceId: 'enr-1',
        metadata: {},
        similarity: 0.92,
      },
      {
        content: 'Previous interaction: discussed pricing',
        sourceType: 'conversation',
        sourceId: 'conv-1',
        metadata: {},
        similarity: 0.85,
      },
    ];

    const formatted = formatMemoryContext(results);
    expect(formatted).toContain('Relevant context from memory');
    expect(formatted).toContain('contact_enrichment');
    expect(formatted).toContain('0.92');
    expect(formatted).toContain('Acme Corp');
    expect(formatted).toContain('discussed pricing');
  });
});
