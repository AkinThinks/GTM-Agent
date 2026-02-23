/**
 * Pre-built Playbook Templates
 *
 * Ready-to-run GTM playbooks based on the most common use cases
 * real sales and marketing teams are asking for.
 */
import type { PlaybookDefinition } from './types.js';

export interface PlaybookTemplate extends PlaybookDefinition {
  icon: string;
  estimatedMinutes: number;
  difficulty: 'easy' | 'medium' | 'advanced';
  tags: string[];
  /** Prompt sent to the LLM agent for research-first steps */
  agentPrompt?: string;
}

export const PLAYBOOK_TEMPLATES: PlaybookTemplate[] = [
  // ─── Template 1: Find ICP Matches ─────────────────────────────
  {
    id: 'tpl_find_icp_matches',
    name: 'Find Companies Matching My ICP',
    description: 'Search for companies that match your ideal customer profile, enrich with contact details, and save to your CRM.',
    category: 'prospecting',
    icon: '🎯',
    estimatedMinutes: 2,
    difficulty: 'easy',
    tags: ['prospecting', 'enrichment', 'quick-win'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'icp_description', type: 'string', required: true, description: 'Describe your ideal customer (e.g., "VP Sales at B2B SaaS companies, 50-500 employees, Series A-C funded")' },
      { name: 'company_count', type: 'number', required: false, default: 10, description: 'Number of companies to find' },
      { name: 'location', type: 'string', required: false, default: 'United States', description: 'Target location' },
    ],
    agentPrompt: `You are finding companies that match the user's ICP (Ideal Customer Profile).

User's ICP: {{icp_description}}
Target count: {{company_count}}
Location: {{location}}

Steps:
1. Use Apollo to search for companies matching this ICP
2. For each company found, enrich with key details (size, funding, tech stack, recent news)
3. Find the best contact at each company (matching the role in the ICP)
4. Verify email addresses
5. Score each prospect on fit (0-100) based on how closely they match the ICP

Return results as a structured list with: company name, website, employee count, funding stage, best contact name, title, verified email, fit score, and a one-sentence reason why they're a good fit.`,
    steps: [
      {
        id: 'search',
        type: 'search_contacts',
        name: 'Search for ICP matches',
        config: { toolId: 'apollo', query: { description: '{{icp_description}}', limit: '{{company_count}}', location: '{{location}}' } },
        onFailure: 'stop',
      },
      {
        id: 'enrich',
        type: 'enrich_contact',
        name: 'Enrich with company details',
        config: { toolId: 'apollo', contacts: '{{search.result}}' },
        condition: '{{search.result.length}} > 0',
        onFailure: 'skip',
      },
      {
        id: 'score',
        type: 'agent_action',
        name: 'AI scores each prospect on fit',
        config: { toolId: 'agent', action: 'score_prospects', contacts: '{{enrich.result}}', icp: '{{icp_description}}' },
        condition: '{{enrich.result.length}} > 0',
        onFailure: 'skip',
      },
    ],
  },

  // ─── Template 2: Enrich Contacts ──────────────────────────────
  {
    id: 'tpl_enrich_contacts',
    name: 'Enrich Contacts with Verified Emails',
    description: 'Take a list of names or companies and find verified email addresses, phone numbers, and company data.',
    category: 'enrichment',
    icon: '📊',
    estimatedMinutes: 3,
    difficulty: 'easy',
    tags: ['enrichment', 'email-verification', 'quick-win'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'contacts', type: 'string', required: true, description: 'Paste a list of names and companies (one per line, e.g., "Sarah Chen, TechFlow Inc")' },
      { name: 'enrich_fields', type: 'string', required: false, default: 'email,phone,title,company_size,funding', description: 'Fields to enrich' },
    ],
    agentPrompt: `You are enriching a list of contacts with verified business data.

Contacts to enrich:
{{contacts}}

Fields requested: {{enrich_fields}}

For each contact:
1. Search Apollo for the person at their company
2. Verify their email address is deliverable
3. Pull company data: size, funding, industry, tech stack
4. Flag any contacts where the email couldn't be verified

Return a structured table with all enriched data. Mark email confidence as: verified, likely, or unverified.`,
    steps: [
      {
        id: 'parse',
        type: 'agent_action',
        name: 'Parse contact list',
        config: { toolId: 'agent', action: 'parse_contacts', input: '{{contacts}}' },
        onFailure: 'stop',
      },
      {
        id: 'enrich',
        type: 'enrich_contact',
        name: 'Enrich each contact via Apollo',
        config: { toolId: 'apollo', contacts: '{{parse.result}}', fields: '{{enrich_fields}}' },
        onFailure: 'skip',
      },
      {
        id: 'verify',
        type: 'agent_action',
        name: 'Verify emails and compile results',
        config: { toolId: 'agent', action: 'verify_emails', contacts: '{{enrich.result}}' },
        condition: '{{enrich.result.length}} > 0',
        onFailure: 'skip',
      },
    ],
  },

  // ─── Template 3: Research-First Outreach ──────────────────────
  {
    id: 'tpl_research_outreach',
    name: 'Draft Personalized Outreach',
    description: 'Research each prospect deeply, find personalization angles, then draft emails that reference specific findings. No generic "AI slop."',
    category: 'outreach',
    icon: '✍️',
    estimatedMinutes: 5,
    difficulty: 'medium',
    tags: ['outreach', 'personalization', 'research-first', 'quick-win'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'prospects', type: 'string', required: true, description: 'List of prospects (name + company, one per line)' },
      { name: 'your_product', type: 'string', required: true, description: 'What your product does and who it helps (1-2 sentences)' },
      { name: 'tone', type: 'string', required: false, default: 'professional but conversational', description: 'Email tone (e.g., casual, professional, direct)' },
      { name: 'send_emails', type: 'boolean', required: false, default: false, description: 'Auto-send emails after approval? (Requires SendGrid)' },
    ],
    agentPrompt: `You are crafting hyper-personalized outreach emails. The key rule: RESEARCH FIRST, WRITE SECOND.

Prospects: {{prospects}}
Product: {{your_product}}
Tone: {{tone}}

For EACH prospect, follow this exact process:

**Step 1 — Deep Research** (spend most of your time here):
- Search for recent news about their company (funding, product launches, partnerships, hiring)
- Look at their LinkedIn activity (posts, comments, job changes)
- Check their company's tech stack and recent changes
- Find any mutual connections, shared interests, or common ground
- Identify a SPECIFIC pain point your product could solve for them

**Step 2 — Find the Angle**:
- What is the ONE most compelling reason this person should talk to you?
- What specific data point or event makes this relevant RIGHT NOW?
- Do NOT use generic openers like "I noticed your company is growing" or "I came across your profile"

**Step 3 — Draft the Email**:
- Subject line: Short, specific, references something from research (no clickbait)
- Opening line: Reference a specific finding from your research (a quote they said, an article about their company, a recent hire)
- Value prop: Connect their specific situation to how your product helps (1-2 sentences max)
- CTA: Simple, low-commitment ask (15-min call, share a relevant case study)
- Total length: Under 120 words

**Step 4 — Quality Check**:
- Would a human sales rep be proud to send this? If not, rewrite.
- Is the personalization specific enough that it couldn't apply to anyone else? If not, dig deeper.
- Does it sound like a real person wrote it? No AI-sounding phrases.

Output format for each prospect:
- Research findings (bullet points)
- Personalization angle chosen
- Subject line
- Email body
- Confidence score (1-10) on how good this email is`,
    steps: [
      {
        id: 'parse_prospects',
        type: 'agent_action',
        name: 'Parse prospect list',
        config: { toolId: 'agent', action: 'parse_contacts', input: '{{prospects}}' },
        onFailure: 'stop',
      },
      {
        id: 'research',
        type: 'agent_action',
        name: 'Deep research each prospect',
        config: { toolId: 'agent', action: 'research_prospects', prospects: '{{parse_prospects.result}}' },
        onFailure: 'stop',
      },
      {
        id: 'enrich',
        type: 'enrich_contact',
        name: 'Enrich with verified emails',
        config: { toolId: 'apollo', contacts: '{{parse_prospects.result}}' },
        onFailure: 'skip',
      },
      {
        id: 'draft',
        type: 'agent_action',
        name: 'Draft personalized emails',
        config: {
          toolId: 'agent',
          action: 'draft_emails',
          research: '{{research.result}}',
          contacts: '{{enrich.result}}',
          product: '{{your_product}}',
          tone: '{{tone}}',
        },
        onFailure: 'stop',
      },
      {
        id: 'send',
        type: 'send_email',
        name: 'Send approved emails',
        config: { toolId: 'sendgrid', emails: '{{draft.result}}' },
        condition: '{{send_emails}} == true',
        onFailure: 'skip',
      },
    ],
  },

  // ─── Template 4: Pre-Meeting Company Brief ────────────────────
  {
    id: 'tpl_company_brief',
    name: 'Research a Company Before My Meeting',
    description: 'Get a comprehensive one-page brief on a company: what they do, recent news, key people, tech stack, potential pain points, and talking points.',
    category: 'research',
    icon: '🔎',
    estimatedMinutes: 1,
    difficulty: 'easy',
    tags: ['research', 'meetings', 'quick-win'],
    requiredIntegrations: [],
    variables: [
      { name: 'company_name', type: 'string', required: true, description: 'Company name (e.g., "Stripe")' },
      { name: 'contact_name', type: 'string', required: false, description: 'Name of the person you\'re meeting (optional)' },
      { name: 'meeting_context', type: 'string', required: false, description: 'What\'s the meeting about? (e.g., "Demo of our analytics product")' },
    ],
    agentPrompt: `You are preparing a pre-meeting company research brief.

Company: {{company_name}}
Meeting with: {{contact_name}}
Context: {{meeting_context}}

Create a comprehensive brief covering:

**Company Overview**
- What they do (one paragraph)
- Founded, headquarters, employee count
- Funding history and investors
- Key products/services

**Recent News & Activity** (last 90 days)
- Press releases, product launches, partnerships
- Leadership changes
- Funding rounds or acquisitions
- Any public challenges or controversies

**Key People**
- CEO, CTO, and other C-suite
- The person you're meeting: their background, career history, recent LinkedIn posts/activity
- Mutual connections if any

**Tech Stack & Tools**
- Known technologies they use
- Recent tech stack changes (new tools adopted, migrations)

**Competitive Landscape**
- Main competitors
- How they differentiate
- Market position

**Potential Pain Points** (based on their stage, size, and industry)
- What challenges companies like this typically face
- Where your product might help

**Suggested Talking Points**
- 3-5 conversation starters based on your research
- Questions to ask that show you've done your homework
- Connection points between their needs and your meeting context

Format as a clean, scannable one-page brief with headers and bullet points. Keep it factual — flag anything you're not confident about.`,
    steps: [
      {
        id: 'research',
        type: 'agent_action',
        name: 'Research company thoroughly',
        config: { toolId: 'agent', action: 'company_research', company: '{{company_name}}', contact: '{{contact_name}}' },
        onFailure: 'stop',
      },
      {
        id: 'enrich_contact',
        type: 'enrich_contact',
        name: 'Enrich meeting contact',
        config: { toolId: 'apollo', name: '{{contact_name}}', company: '{{company_name}}' },
        condition: '{{contact_name}} != ""',
        onFailure: 'skip',
      },
      {
        id: 'compile',
        type: 'agent_action',
        name: 'Compile meeting brief',
        config: {
          toolId: 'agent',
          action: 'compile_brief',
          research: '{{research.result}}',
          contact_data: '{{enrich_contact.result}}',
          context: '{{meeting_context}}',
        },
        onFailure: 'stop',
      },
    ],
  },

  // ─── Template 5: Buying Signal Monitor ────────────────────────
  {
    id: 'tpl_buying_signals',
    name: 'Monitor Accounts for Buying Signals',
    description: 'Watch a list of target accounts for job changes, funding rounds, new hires, tech stack changes, and other buying signals. Get alerted when something happens.',
    category: 'monitoring',
    icon: '📡',
    estimatedMinutes: 3,
    difficulty: 'medium',
    tags: ['signals', 'monitoring', 'intent', 'accounts'],
    requiredIntegrations: ['apollo'],
    variables: [
      { name: 'accounts', type: 'string', required: true, description: 'List of company names to monitor (one per line)' },
      { name: 'signal_types', type: 'string', required: false, default: 'funding,hiring,leadership_change,tech_stack,product_launch', description: 'Types of signals to watch for' },
      { name: 'notify_channel', type: 'string', required: false, default: 'email', description: 'How to notify you: email, slack, or webhook' },
    ],
    agentPrompt: `You are monitoring target accounts for buying signals — events that indicate a company might be ready to buy.

Accounts to monitor:
{{accounts}}

Signal types to watch: {{signal_types}}

For each account, check for:

**Funding Signals**
- New funding round announced
- Acquisition (buyer or target)
- IPO filing or rumors

**Hiring Signals**
- New VP/C-level hire (especially in roles relevant to your product)
- Rapid hiring in a specific department (indicates growth/investment)
- Key departure that creates a gap

**Tech Stack Signals**
- Recently adopted or dropped a competitor's product
- Job postings mentioning new tech evaluation
- Integration marketplace activity

**Product/Business Signals**
- New product launch
- Expansion to new market/region
- Partnership announcement
- Earnings report with relevant keywords

**Negative Signals (Risks)**
- Layoffs
- Leadership exodus
- Negative press

For each signal found:
1. Classify it: hot (act now), warm (watch closely), or informational
2. Explain WHY this is a buying signal
3. Suggest a specific outreach action (what to say, who to contact)

Output format:
- Account name
- Signal type
- Signal detail
- Date detected
- Heat level (hot/warm/info)
- Recommended action`,
    steps: [
      {
        id: 'parse_accounts',
        type: 'agent_action',
        name: 'Parse account list',
        config: { toolId: 'agent', action: 'parse_accounts', input: '{{accounts}}' },
        onFailure: 'stop',
      },
      {
        id: 'scan_signals',
        type: 'agent_action',
        name: 'Scan for buying signals',
        config: {
          toolId: 'agent',
          action: 'scan_buying_signals',
          accounts: '{{parse_accounts.result}}',
          signal_types: '{{signal_types}}',
        },
        onFailure: 'stop',
      },
      {
        id: 'enrich_contacts',
        type: 'enrich_contact',
        name: 'Enrich contacts at hot accounts',
        config: { toolId: 'apollo', accounts: '{{scan_signals.result}}', filter: 'hot' },
        condition: '{{scan_signals.result.hot_count}} > 0',
        onFailure: 'skip',
      },
      {
        id: 'notify',
        type: 'webhook',
        name: 'Send signal alerts',
        config: {
          url: '{{notify_channel}}',
          method: 'POST',
          body: { signals: '{{scan_signals.result}}', contacts: '{{enrich_contacts.result}}' },
        },
        onFailure: 'skip',
      },
    ],
  },
];

/**
 * Get all available playbook templates.
 */
export function getPlaybookTemplates(): PlaybookTemplate[] {
  return PLAYBOOK_TEMPLATES;
}

/**
 * Get a template by ID.
 */
export function getPlaybookTemplate(id: string): PlaybookTemplate | undefined {
  return PLAYBOOK_TEMPLATES.find((t) => t.id === id);
}

/**
 * Get templates by category.
 */
export function getTemplatesByCategory(category: string): PlaybookTemplate[] {
  return PLAYBOOK_TEMPLATES.filter((t) => t.category === category);
}

/**
 * Get templates by tag.
 */
export function getTemplatesByTag(tag: string): PlaybookTemplate[] {
  return PLAYBOOK_TEMPLATES.filter((t) => t.tags.includes(tag));
}
