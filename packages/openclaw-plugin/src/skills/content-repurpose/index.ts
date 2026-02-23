import { callLLM } from '@gtm/agent-core';
import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { eq } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import { getRepurposeSystemPrompt, getRepurposeUserPrompt } from './prompts.js';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('content-repurpose');

interface RepurposeResult {
  posts: Array<{
    content: string;
    hashtags: string[];
    characterCount: number;
  }>;
}

/**
 * Fetch URL content via a simple HTTP request.
 */
async function fetchUrlContent(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'SalesParrot-ContentRepurpose/1.0' },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();

    // Basic HTML to text extraction
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 10000);
  } catch (error) {
    logger.warn({ url, error }, 'Failed to fetch URL content');
    throw new Error(`Could not fetch content from ${url}`);
  }
}

/**
 * Get the user's voice style from their onboarding state.
 */
async function getVoiceStyle(tenantId: string): Promise<string | undefined> {
  try {
    const db = getDb();
    const [state] = await db
      .select({ voiceStyle: dbSchema.onboardingState.voiceStyle })
      .from(dbSchema.onboardingState)
      .where(eq(dbSchema.onboardingState.tenantId, tenantId))
      .limit(1);
    return state?.voiceStyle ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * Execute the content repurposing skill.
 */
export async function repurposeContent(
  tenantId: string,
  url: string,
  format: 'linkedin_post' | 'twitter_thread' | 'email_snippet',
  count: number = 3,
): Promise<RepurposeResult> {
  logger.info({ tenantId, url, format, count }, 'Repurposing content');

  const sourceContent = await fetchUrlContent(url);
  const voiceStyle = await getVoiceStyle(tenantId);

  const response = await callLLM(
    [{ role: 'user', content: getRepurposeUserPrompt(sourceContent, format, count) }],
    {
      system: getRepurposeSystemPrompt(voiceStyle),
      temperature: 0.7,
      maxTokens: 2048,
    },
  );

  const cleaned = response.content
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim();

  const result: RepurposeResult = JSON.parse(cleaned);

  logger.info({ tenantId, postCount: result.posts.length }, 'Content repurposed');

  return result;
}

/**
 * Register the content repurpose tool with OpenClaw.
 */
export function registerContentRepurposeTool(api: OpenClawPluginApi, tenantId: string): void {
  api.registerTool({
    name: 'gtm_repurpose_content',
    description: 'Repurpose a blog post or article into social media posts or email snippets, matching the user\'s voice style.',
    parameters: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL of the blog post or article to repurpose',
        },
        format: {
          type: 'string',
          enum: ['linkedin_post', 'twitter_thread', 'email_snippet'],
          description: 'Output format for the repurposed content',
        },
        count: {
          type: 'number',
          minimum: 1,
          maximum: 10,
          description: 'Number of posts/snippets to generate (default: 3)',
        },
      },
      required: ['url', 'format'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const result = await repurposeContent(
        tenantId,
        params['url'] as string,
        params['format'] as 'linkedin_post' | 'twitter_thread' | 'email_snippet',
        (params['count'] as number) ?? 3,
      );

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    },
  });

  logger.info('Registered gtm_repurpose_content tool');
}
