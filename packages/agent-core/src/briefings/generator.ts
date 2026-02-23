import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq, gte, count, sql, desc } from 'drizzle-orm';
import { callLLM } from '../llm/client.js';
import { createLogger } from '@gtm/shared';

const logger = createLogger('briefing-generator');

export interface BriefingContent {
  narrative: string;
  metrics: {
    emailsSent: number;
    repliesReceived: number;
    meetingsBooked: number;
    contactsEngaged: number;
    newProspects: number;
    dealsAdvanced: number;
  };
  highlights: Array<{
    type: 'win' | 'risk' | 'opportunity' | 'insight';
    text: string;
    contactId?: string;
  }>;
  risks: string[];
  opportunities: string[];
}

export type BriefingType = 'morning' | 'evening' | 'weekly' | 'alert';

const BRIEFING_PROMPTS: Record<BriefingType, string> = {
  morning: `You are a GTM briefing assistant. Generate a concise MORNING briefing. Focus on what's ahead today: follow-ups due, campaigns in progress, opportunities to pursue. Be forward-looking and action-oriented.`,
  evening: `You are a GTM briefing assistant. Generate a concise EVENING recap. Summarize what happened today: wins, misses, metrics changes, and what to prioritize tomorrow.`,
  weekly: `You are a GTM briefing assistant. Generate a WEEKLY summary. Compare this week to last week. Highlight trends, biggest wins, areas of concern, and strategic recommendations for next week.`,
  alert: `You are a GTM briefing assistant. Generate an URGENT ALERT briefing. Something noteworthy happened that needs immediate attention. Be concise and action-focused.`,
};

function getLookbackHours(type: BriefingType): number {
  switch (type) {
    case 'morning': return 24;
    case 'evening': return 16; // workday
    case 'weekly': return 168; // 7 days
    case 'alert': return 4;
  }
}

/**
 * Generate a briefing for a tenant by querying recent activity and summarizing via LLM.
 */
export async function generateBriefing(tenantId: string, type: BriefingType = 'morning'): Promise<{
  id: string;
  tenantId: string;
  date: string;
  content: BriefingContent;
  generatedAt: Date;
}> {
  const db = getDb();
  const lookbackMs = getLookbackHours(type) * 60 * 60 * 1000;
  const since = new Date(Date.now() - lookbackMs);
  const today = new Date().toISOString().split('T')[0]!;

  logger.info({ tenantId, type, since: since.toISOString() }, 'Generating briefing');

  // Query last 24h activity in parallel
  const [
    recentRuns,
    recentSignals,
    pipelineCounts,
    recentContacts,
  ] = await Promise.all([
    // Agent runs in last 24h
    db
      .select({
        id: schema.agentRuns.id,
        status: schema.agentRuns.status,
        output: schema.agentRuns.output,
        createdAt: schema.agentRuns.createdAt,
      })
      .from(schema.agentRuns)
      .where(gte(schema.agentRuns.createdAt, since))
      .orderBy(desc(schema.agentRuns.createdAt))
      .limit(20),

    // Signals in last 24h
    db
      .select({
        id: schema.signals.id,
        type: schema.signals.type,
        source: schema.signals.source,
        data: schema.signals.data,
        createdAt: schema.signals.createdAt,
      })
      .from(schema.signals)
      .where(gte(schema.signals.createdAt, since))
      .orderBy(desc(schema.signals.createdAt))
      .limit(20),

    // Current pipeline counts
    db
      .select({
        stage: schema.pipelineStages.stage,
        count: count(),
      })
      .from(schema.pipelineStages)
      .where(sql`${schema.pipelineStages.exitedAt} IS NULL`)
      .groupBy(schema.pipelineStages.stage),

    // New contacts in last 24h
    db
      .select({ count: count() })
      .from(schema.contacts)
      .where(gte(schema.contacts.createdAt, since)),
  ]);

  // Build pipeline summary
  const pipeline: Record<string, number> = {};
  for (const row of pipelineCounts) {
    pipeline[row.stage] = row.count;
  }

  const newContactCount = recentContacts[0]?.count ?? 0;
  const completedRuns = recentRuns.filter((r) => r.status === 'completed');
  const failedRuns = recentRuns.filter((r) => r.status === 'failed');

  // Build LLM prompt with real data
  const activitySummary = {
    period: 'Last 24 hours',
    agentRuns: {
      total: recentRuns.length,
      completed: completedRuns.length,
      failed: failedRuns.length,
      summaries: completedRuns.slice(0, 5).map((r) => r.output).filter(Boolean),
    },
    signals: recentSignals.map((s) => ({
      type: s.type,
      source: s.source,
    })),
    pipeline,
    newContacts: newContactCount,
  };

  const systemPrompt = `${BRIEFING_PROMPTS[type]}

Return ONLY valid JSON matching this structure:
{
  "narrative": "A 2-3 sentence executive summary of the day's activity. Be specific about numbers.",
  "metrics": {
    "emailsSent": <number>,
    "repliesReceived": <number>,
    "meetingsBooked": <number>,
    "contactsEngaged": <number>,
    "newProspects": <number>,
    "dealsAdvanced": <number>
  },
  "highlights": [
    { "type": "win|risk|opportunity|insight", "text": "Brief highlight text" }
  ],
  "risks": ["Brief risk descriptions"],
  "opportunities": ["Brief opportunity descriptions"]
}

Be data-driven. If activity is low, note it honestly. Keep the narrative under 200 words.`;

  let content: BriefingContent;

  try {
    const response = await callLLM(
      [{ role: 'user', content: `Activity data:\n${JSON.stringify(activitySummary, null, 2)}` }],
      {
        system: systemPrompt,
        temperature: 0.4,
        maxTokens: 1024,
      },
    );

    // Parse LLM response, stripping any markdown code fences
    const cleaned = response.content
      .replace(/```json\s*/g, '')
      .replace(/```\s*/g, '')
      .trim();
    content = JSON.parse(cleaned);
  } catch (error) {
    logger.warn({ error }, 'LLM briefing generation failed, using fallback');

    // Fallback to data-only briefing
    content = {
      narrative: `In the last 24 hours, your agent completed ${completedRuns.length} runs${failedRuns.length > 0 ? ` (${failedRuns.length} failed)` : ''}. ${newContactCount} new contacts were added. Pipeline: ${Object.entries(pipeline).map(([s, c]) => `${c} ${s}`).join(', ') || 'no active stages'}.`,
      metrics: {
        emailsSent: 0,
        repliesReceived: 0,
        meetingsBooked: 0,
        contactsEngaged: newContactCount,
        newProspects: newContactCount,
        dealsAdvanced: pipeline['deal'] ?? 0,
      },
      highlights: completedRuns.slice(0, 3).map((r) => ({
        type: 'insight' as const,
        text: r.output ?? `Run ${r.id.slice(0, 8)} completed`,
      })),
      risks: failedRuns.length > 0 ? [`${failedRuns.length} agent runs failed in the last 24h`] : [],
      opportunities: [],
    };
  }

  // Store briefing in DB
  const [briefing] = await db
    .insert(schema.briefings)
    .values({
      tenantId,
      date: today,
      type,
      content,
    })
    .returning();

  logger.info({ tenantId, briefingId: briefing.id }, 'Briefing generated');

  return {
    id: briefing.id,
    tenantId: briefing.tenantId,
    date: today,
    content,
    generatedAt: briefing.generatedAt,
  };
}
