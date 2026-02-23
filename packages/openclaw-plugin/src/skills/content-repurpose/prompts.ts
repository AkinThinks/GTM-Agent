/**
 * Prompts for content repurposing skill.
 */

export function getRepurposeSystemPrompt(voiceStyle?: string): string {
  const voiceInstruction = voiceStyle
    ? `Write in the following voice style: "${voiceStyle}". Match this tone consistently.`
    : 'Write in a professional, engaging tone suitable for B2B audiences.';

  return `You are a content repurposing expert for B2B sales and marketing teams.

${voiceInstruction}

Your job is to take source content (blog posts, articles, etc.) and transform it into engaging social media posts and email snippets.

Guidelines:
- Keep LinkedIn posts under 3000 characters with line breaks for readability
- Twitter threads should have 3-7 tweets, each under 280 characters
- Email snippets should be 2-3 sentences max, punchy and action-oriented
- Include relevant hashtags for social posts (3-5 max)
- Focus on insights, data points, and actionable takeaways from the source
- Make each piece standalone — don't assume the reader has seen the source
- Use hooks and pattern interrupts to grab attention
- End with a question or CTA when appropriate

Return ONLY valid JSON matching this structure:
{
  "posts": [
    {
      "content": "The full post text",
      "hashtags": ["hashtag1", "hashtag2"],
      "characterCount": 123
    }
  ]
}`;
}

export function getRepurposeUserPrompt(
  sourceContent: string,
  format: string,
  count: number,
): string {
  const formatLabels: Record<string, string> = {
    linkedin_post: 'LinkedIn posts',
    twitter_thread: 'Twitter/X thread tweets',
    email_snippet: 'email snippets',
  };

  const formatLabel = formatLabels[format] ?? format;

  return `Source content:
---
${sourceContent.slice(0, 8000)}
---

Generate ${count} ${formatLabel} from this content. Each should highlight a different angle or insight.`;
}
