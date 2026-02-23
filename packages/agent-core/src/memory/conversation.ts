import { createLogger, generateId } from '@gtm/shared';
import { withTenantDb, conversationMessages } from '@gtm/db';
import { eq, desc } from 'drizzle-orm';

const logger = createLogger('conversation-memory');

export interface ConversationEntry {
  role: 'user' | 'assistant';
  content: string;
  runId?: string;
  metadata?: Record<string, unknown>;
}

export async function saveMessage(
  tenantId: string,
  entry: ConversationEntry,
): Promise<void> {
  await withTenantDb(tenantId, async (db) => {
    await db.insert(conversationMessages).values({
      tenantId,
      runId: entry.runId ?? null,
      role: entry.role,
      content: entry.content,
      metadata: entry.metadata ?? {},
    });
  });
  logger.debug({ tenantId, role: entry.role }, 'Saved conversation message');
}

export async function getRecentMessages(
  tenantId: string,
  limit: number = 20,
): Promise<ConversationEntry[]> {
  const results = await withTenantDb(tenantId, async (db) => {
    return db
      .select()
      .from(conversationMessages)
      .where(eq(conversationMessages.tenantId, tenantId))
      .orderBy(desc(conversationMessages.createdAt))
      .limit(limit);
  });

  return results.reverse().map((r) => ({
    role: r.role as 'user' | 'assistant',
    content: r.content,
    runId: r.runId ?? undefined,
    metadata: r.metadata as Record<string, unknown>,
  }));
}

export async function getRunMessages(
  tenantId: string,
  runId: string,
): Promise<ConversationEntry[]> {
  const results = await withTenantDb(tenantId, async (db) => {
    return db
      .select()
      .from(conversationMessages)
      .where(eq(conversationMessages.runId, runId))
      .orderBy(conversationMessages.createdAt);
  });

  return results.map((r) => ({
    role: r.role as 'user' | 'assistant',
    content: r.content,
    runId: r.runId ?? undefined,
    metadata: r.metadata as Record<string, unknown>,
  }));
}
