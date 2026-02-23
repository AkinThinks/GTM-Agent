import { createLogger } from '@gtm/shared';
import { getConfigSafe } from '../config.js';

const logger = createLogger('embedding-client');

export interface EmbeddingProvider {
  generateEmbedding(text: string): Promise<number[]>;
  generateEmbeddings(texts: string[]): Promise<number[][]>;
  readonly dimensions: number;
}

/**
 * OpenAI-compatible embedding provider.
 * Uses text-embedding-3-small (1536 dimensions) by default.
 */
export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  readonly dimensions = 1536;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;

  constructor(options?: { apiKey?: string; model?: string; baseUrl?: string }) {
    this.apiKey = options?.apiKey ?? process.env['OPENAI_API_KEY'] ?? '';
    this.model = options?.model ?? 'text-embedding-3-small';
    this.baseUrl = options?.baseUrl ?? 'https://api.openai.com/v1';
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const [result] = await this.generateEmbeddings([text]);
    return result;
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const response = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input: texts, model: this.model }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Embedding API error ${response.status}: ${body}`);
    }

    const data = (await response.json()) as {
      data: Array<{ embedding: number[]; index: number }>;
    };

    return data.data
      .sort((a, b) => a.index - b.index)
      .map((d) => d.embedding);
  }
}

/**
 * Deterministic hash-based embedding for testing.
 * Produces consistent vectors from text content without an external API.
 */
export class HashEmbeddingProvider implements EmbeddingProvider {
  readonly dimensions: number;

  constructor(dimensions: number = 1536) {
    this.dimensions = dimensions;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    return this.hashToVector(text);
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.hashToVector(t));
  }

  private hashToVector(text: string): number[] {
    const vector = new Array(this.dimensions).fill(0);
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i);
      const idx = (charCode * (i + 1) * 31) % this.dimensions;
      vector[idx] += (charCode / 127) - 0.5;
    }
    // Normalize
    const magnitude = Math.sqrt(vector.reduce((sum: number, v: number) => sum + v * v, 0));
    if (magnitude > 0) {
      for (let i = 0; i < vector.length; i++) {
        vector[i] /= magnitude;
      }
    }
    return vector;
  }
}

// Singleton provider
let _provider: EmbeddingProvider | null = null;

export function getEmbeddingProvider(): EmbeddingProvider {
  if (!_provider) {
    const config = getConfigSafe();
    const openaiKey = process.env['OPENAI_API_KEY'];

    if (openaiKey) {
      _provider = new OpenAIEmbeddingProvider({ apiKey: openaiKey });
      logger.info('Using OpenAI embedding provider');
    } else {
      _provider = new HashEmbeddingProvider();
      logger.warn('No OPENAI_API_KEY set, using hash-based embedding provider (for development only)');
    }
  }
  return _provider;
}

export function setEmbeddingProvider(provider: EmbeddingProvider): void {
  _provider = provider;
}

export function resetEmbeddingProvider(): void {
  _provider = null;
}
