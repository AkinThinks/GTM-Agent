import { v4 as uuidv4 } from 'uuid';

export function generateId(): string {
  return uuidv4();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
}

export function estimateCostCents(promptTokens: number, completionTokens: number, model: string): number {
  // Pricing in USD per 100K tokens
  const pricing: Record<string, { input: number; output: number }> = {
    // Kimi (Moonshot AI) — primary provider
    'kimi-k2.5': { input: 0.06, output: 0.3 },
    'kimi-k2': { input: 0.06, output: 0.25 },
    // OpenAI
    'gpt-4o': { input: 0.25, output: 1.0 },
    'gpt-4o-mini': { input: 0.015, output: 0.06 },
    // Anthropic (fallback)
    'claude-sonnet-4-20250514': { input: 0.3, output: 1.5 },
    'claude-opus-4-20250514': { input: 1.5, output: 7.5 },
    'claude-haiku-4-20250506': { input: 0.08, output: 0.4 },
  };

  const modelPricing = pricing[model] ?? pricing['kimi-k2.5']!;
  const inputCost = (promptTokens / 100_000) * modelPricing.input;
  const outputCost = (completionTokens / 100_000) * modelPricing.output;
  return Math.ceil((inputCost + outputCost) * 100);
}
