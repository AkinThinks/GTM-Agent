/**
 * Token Counter
 *
 * Tracks token usage per tenant, per model, per run.
 * Stores snapshots in-memory with periodic flush to database.
 */
import { createLogger } from '@gtm/shared';
import { estimateCostCents } from '@gtm/shared';

const logger = createLogger('token-counter');

export interface TokenUsageRecord {
  tenantId: string;
  runId: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costCents: number;
  timestamp: string;
}

export interface TenantTokenSummary {
  tenantId: string;
  period: string; // YYYY-MM
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  totalCostCents: number;
  runCount: number;
  modelBreakdown: Record<string, { promptTokens: number; completionTokens: number; costCents: number }>;
}

// In-memory buffer for token records before flushing to DB
const buffer: TokenUsageRecord[] = [];
const FLUSH_INTERVAL_MS = 30_000; // Flush every 30 seconds
const MAX_BUFFER_SIZE = 500;

let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushCallback: ((records: TokenUsageRecord[]) => Promise<void>) | null = null;

/**
 * Register a callback to handle flushing token records to persistent storage.
 */
export function setTokenFlushHandler(handler: (records: TokenUsageRecord[]) => Promise<void>): void {
  flushCallback = handler;
}

/**
 * Start the periodic flush timer.
 */
export function startTokenCounter(): void {
  if (flushTimer) return;
  flushTimer = setInterval(flushBuffer, FLUSH_INTERVAL_MS);
  logger.info('Token counter started');
}

/**
 * Stop the periodic flush timer and flush remaining records.
 */
export async function stopTokenCounter(): Promise<void> {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
  await flushBuffer();
  logger.info('Token counter stopped');
}

/**
 * Record token usage for a single LLM call.
 */
export function recordTokenUsage(
  tenantId: string,
  runId: string,
  model: string,
  promptTokens: number,
  completionTokens: number,
): TokenUsageRecord {
  const totalTokens = promptTokens + completionTokens;
  const costCents = estimateCostCents(promptTokens, completionTokens, model);

  const record: TokenUsageRecord = {
    tenantId,
    runId,
    model,
    promptTokens,
    completionTokens,
    totalTokens,
    costCents,
    timestamp: new Date().toISOString(),
  };

  buffer.push(record);

  logger.debug({
    tenantId,
    runId,
    model,
    totalTokens,
    costCents,
  }, 'Token usage recorded');

  // Auto-flush if buffer is full
  if (buffer.length >= MAX_BUFFER_SIZE) {
    flushBuffer().catch((err) => logger.error({ err }, 'Failed to flush token buffer'));
  }

  return record;
}

/**
 * Flush the in-memory buffer to persistent storage.
 */
async function flushBuffer(): Promise<void> {
  if (buffer.length === 0) return;

  const records = buffer.splice(0, buffer.length);

  if (flushCallback) {
    try {
      await flushCallback(records);
      logger.debug({ count: records.length }, 'Flushed token records');
    } catch (err) {
      // Put records back on failure
      buffer.unshift(...records);
      logger.error({ err, count: records.length }, 'Failed to flush token records, re-queued');
    }
  } else {
    logger.warn({ count: records.length }, 'No flush handler registered, discarding token records');
  }
}

/**
 * Get current buffer size (for monitoring).
 */
export function getBufferSize(): number {
  return buffer.length;
}

/**
 * Aggregate in-memory records by tenant for the current period.
 * Used for real-time usage display before DB flush.
 */
export function getInMemoryUsage(tenantId: string): { totalTokens: number; totalCostCents: number; runIds: string[] } {
  const tenantRecords = buffer.filter((r) => r.tenantId === tenantId);
  const runIds = [...new Set(tenantRecords.map((r) => r.runId))];

  return {
    totalTokens: tenantRecords.reduce((sum, r) => sum + r.totalTokens, 0),
    totalCostCents: tenantRecords.reduce((sum, r) => sum + r.costCents, 0),
    runIds,
  };
}
