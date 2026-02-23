# SalesParrot — Product Requirements Document (v2: GTM Brain Edition)

## 1. Product Vision

SalesParrot is a single GTM brain for founders and revenue teams — an autonomous agent that sees every sales and marketing channel, remembers everything that has been tried, and takes initiative to grow pipeline and revenue while its human works on higher-leverage tasks.

It:

- Uses the tools you already pay for (LinkedIn, Apollo, Instantly, HubSpot, Webflow, Buffer, GA, ad platforms, etc.) by operating a secure cloud desktop and APIs where available.
- Communicates through channels you already live in (Slack, WhatsApp, web, mobile).
- Wraps all activity in a conversation-first UX and an adaptive dashboard that feels like a co-founder giving you a live GTM story, not a static analytics page.

**Vision statement:** Give every GTM owner a tireless, trustworthy GTM partner that can design, run, and improve their entire sales and marketing engine.

## 2. Objectives & Success Metrics

### Business Objectives

- Make SalesParrot the default "GTM brain" for AI-savvy founders and GTM teams.
- Demonstrably outperform generic AI SDR tools and siloed marketing automation in meetings booked, pipeline created, and time saved.

### Key Metrics

**Time to First Value:**
- First campaign (sales or content) live within 30 minutes of sign-up.

**Meetings & Pipeline:**
- Per active account: target 5-15 qualified meetings/month by day 60.

**Engagement & Adoption:**
- 3+ user commands/day (Slack/WhatsApp/web).
- 50%+ of outbound actions auto-approved by week 3 (trust proxy).

**Retention & Expansion:**
- 90-day churn < 20% (vs ~70% for AI SDR tools).
- 120%+ net revenue retention via marketplace skills and more seats.

**UX Health:**
- Onboarding completion rate > 75%.
- NPS >= 50 for users who complete 2+ full campaigns.

## 3. Target Users & Personas

### 3.1 Solo/Small-Team B2B Founder (Core Persona)

- Company size: 1-10.
- Owns sales and often marketing.
- Already uses 3-7 tools (LinkedIn, Apollo, Instantly, HubSpot, Webflow, Buffer, GA) but context-switches manually.
- Wants an "employee they don't have to babysit" more than another dashboard.

**Jobs-to-be-done:**
- "Fill my calendar with qualified meetings without me living in LinkedIn and Gmail."
- "Make sure my content actually turns into pipeline, not just likes."
- "Tell me what's working and what I should do next."

### 3.2 GTM Team Lead / Head of Sales or Growth

- Company size: 10-50.
- Manages 2-10 SDRs/marketers.
- Needs team visibility, standardization, and compliance.
- Wants a system that turns rep activity + marketing into a unified GTM engine.

### 3.3 Marketing Operator

- Runs content, social, email, and campaigns.
- Wants to plug content into SalesParrot and get full distribution + attribution without managing 8 tools separately.

## 4. Core Product Concept

SalesParrot is not just an agent that executes tasks; it is a GTM operating system embodied as an agent.

### 4.1 Inputs It Consumes

- **Tools:** LinkedIn, email providers, CRMs, enrichment tools, marketing platforms, CMS, social schedulers, ad platforms, analytics.
- **Data:** past campaigns, messages, replies, meetings, deals, content performance.
- **Human guidance:** ICP definitions, voice, goals, constraints, preferences.

### 4.2 Outputs It Produces

- Meetings, replies, and high-intent conversations.
- Multi-channel content plans, posts, emails, and ads.
- Actionable GTM diagnostics and recommendations.
- Briefings, summaries, and scenario simulations.

### 4.3 Modes of Operation

- **Operator Mode:** Runs your existing playbook more efficiently.
- **Strategist Mode:** Proposes new plays, segments, angles, and channels.
- **Architect Mode:** Designs GTM systems (90-day plans, launch schemes).
- **Advisor Mode:** Explains what's happening and suggests what to do next.

## 5. User Experience — End to End

### 5.1 First Touch: Landing & Conversion

**Goal:** Make users feel "this is my missing GTM brain" in 10 seconds.

- **Hero line:** "Your GTM co-founder that runs sales and marketing while you sleep."
- **Single prompt:** "Describe how you do GTM today."
  - Examples below the input: founder-style workflows ("I cold DM on LinkedIn then use Apollo + Instantly"), team workflows, content-driven workflows.
- Immediately after they type, show a mini "understanding preview":
  - "Got it. You're: founder-led outbound + LinkedIn + cold email + content. I can run 80% of this for you in the first week."
- **Sign-up:** one click (Google/email). No credit card.

### 5.2 Onboarding Interview (3-5 Minutes, Conversational)

Delivered in a chat interface on web, with option to continue in Slack/WhatsApp mid-flow.

**Step 1 — Tools**
- Agent asks: "Which tools do you use?" and shows a visual grid of logos (sales + marketing).
- User taps to select.
- For each: agent briefly explains how it will use it and what's in it for the user.

**Step 2 — ICP & Goals**
- "Describe your ideal customers in your own words."
- Agent reflects structured ICP back and asks:
  - Primary/secondary segments
  - Priority segments for the next 30 days
- Goal prompt: "What are your GTM goals for the next 30 days?" (e.g., "10 meetings with US fintech founders").

**Step 3 — Voice & Brand**
- "Paste 2-3 messages/emails/posts that sound like you."
- If none, agent offers styles: "sharp founder," "friendly educator," "no-BS operator," etc.

**Step 4 — Boundaries & Risk Appetite**
- Sliders and toggles for:
  - How aggressive outbound should be.
  - What must always be approved (first touches, VIPs, new channels).
  - Daily send and connection caps.
- This configures the approval queue and risk profile.

**Step 5 — Command Channels**
- User picks primary + secondary: Slack, WhatsApp, web, email digests.
- Agent sends a welcome message in chosen channel and offers a simple first task ("Say 'show me opportunities I'm missing' to get started").

**Result:** within 5 minutes the agent knows tools, ICP, goals, voice, boundaries, and where to talk to the user.

### 5.3 Tool Connection: Cloud Desktop & APIs

**Experience goals:**
- Feel like "I'm onboarding a human," not doing OAuth hell.
- User always sees exactly what the agent can see.

**Flow:**
- Agent opens a secure cloud browser session per user.
- For each tool:
  - Provides a link: "Click to log me in to LinkedIn."
  - User sees the login page in a live view (like a screen share).
  - User enters credentials directly.
  - Agent confirms access and describes what it will do there.
- For tools with APIs (e.g., CRM, analytics, schedulers), standard OAuth flows are presented, but always explained in plain language.
- User can always revisit a "Tools" page where each tool shows:
  - Status (connected, needs attention).
  - What the agent does with it.
  - Data directions (read, write, both).

### 5.4 The Daily Experience

#### 5.4.1 Morning GTM Briefing

Delivered in Slack/WhatsApp and visible on the home screen.

**Content:**
- Mini narrative: "Here's what happened yesterday and overnight."
- Key metrics by objective: meetings booked, replies, content performance, ad spend vs. targets.
- Highlights:
  - Wins ("3 meetings booked from LinkedIn content").
  - Risks ("Reply rate dropped in segment X").
  - Opportunities ("5 ICP prospects engaged with your competitor's content").
- Each item has one-tap actions ("go deeper," "fix this," "ignore").

#### 5.4.2 Commanding the Agent

Users talk as if to a GTM partner:
- "Fill the rest of March with calls from EU SaaS CTOs."
- "I want to be known for 'X' on LinkedIn — design the next 30 days of content."
- "Turn yesterday's webinar into 10 assets and a follow-up sequence."

The agent responds with:
- A quick summary of its plan ("Here's how I'll do this across LI, email, and ads"), and
- Interactive cards listing actions, each with toggles/approvals.

#### 5.4.3 Real-Time Work View

From any device, user can click "Watch the agent":
- Opens live view of cloud desktop.
- Shows agent browsing LinkedIn, writing messages, using Apollo, scheduling via Buffer, updating CRM, etc.
- User can pause/stop immediately or leave feedback inline ("avoid this segment," "don't use this phrasing").

### 5.5 Adaptive Dashboard (GTM Home)

The web dashboard isn't a flat analytics page; it's a GTM command center.

**Top section: Narrative Strip**
- Plain-language storyline:
  - "You're on track for 11/10 target meetings."
  - "LinkedIn outperforming email 2.1x on replies for founders, reversed for sales leaders."
  - "Content on 'X' topic drives most high-intent visits; 'Y' underperforms."
  - "Biggest risk: over-reliance on segment A; recommend experimenting with segment B."

**Below: 4 Core Zones**

1. **Pipeline Flow**
   - Visual: Prospects Found -> Engaged -> Replied -> Meetings -> Deals.
   - Click any stage to see actual contacts.
   - Agent comments inline: "Biggest drop is from reply -> meeting for segment X."

2. **Channel Cards**
   - LinkedIn, Email, Content, Ads, Referrals, Events, Partners.
   - Each shows:
     - Volume (e.g., prospects touched).
     - Key metric by channel (reply rate, CTR, meeting rate, CAC).
     - Trend vs. last period.

3. **Campaign & Content Cards**
   - Active outbound campaigns with status, next steps, and performance.
   - Content calendar with scheduled posts, themes, and their goals (awareness, engagement, pipeline).

4. **Signal Feed**
   - Real-time events:
     - "Prospect X viewed your pricing page 2x."
     - "Competitor Y launched new feature."
     - "10 ICP accounts engaged with 'AI SDR' topic this week."
   - Each signal has quick actions (e.g., "start a micro-campaign for these 10 accounts").

**Persistent Elements:**
- Command bar at bottom of screen (natural language input).
- Agent status indicator (idle, working, needs approval, blocked).
- Approval queue badge with count and urgency.

**The layout adapts:**
- If user uses mainly outbound: pipeline + outbound campaigns dominate.
- If content-heavy: content + signal feed dominate.
- Rearrangement based on click/engagement patterns over time, with ability to pin/lock favorite elements.

## 6. Functional Requirements

### 6.1 Sales Automation (Beyond "AI SDR")

**Core capabilities:**

**Prospecting:**
- LinkedIn Sales Navigator searches based on ICP and signals.
- Enrichment via tools like Apollo.
- Deduping across CRM and existing lists.

**Outreach:**
- Drafting and scheduling multi-step sequences (email + LI + other channels).
- Personalization based on prospect activity, firmographics, and triggers.
- Respecting rate limits and deliverability constraints.

**Follow-up:**
- Automatic follow-ups based on replies, opens, link clicks.
- Different paths for positive/neutral/negative responses.

**Qualification & Handoff:**
- Tagging prospects with qualification criteria.
- Triggering briefing docs and calendar invites.
- Logging everything in CRM.

**Key requirements:**
- All outbound messages visible and editable before send (based on user risk settings).
- Human-in-the-loop options controllable by campaign.
- Reasoning log for why a prospect was targeted and how messaging was chosen.

### 6.2 Content & Marketing Automation

**Core capabilities:**

**Content ideation:**
- Topic brainstorming based on ICP pain, competitor content, and performance data.

**Content creation:**
- Drafting blog posts, scripts, social posts, email newsletters.
- Generating visual briefs for tools like Canva/Figma.

**Repurposing:**
- Turning a single long-form piece into multiple formats (threads, carousels, shorts, emails).

**Scheduling & publishing:**
- Using tools like Buffer/Hootsuite or native UIs via cloud desktop.
- Posting across LinkedIn, Twitter/X, etc.

**Performance tracking:**
- Engagement by audience segment.
- Attribution to pipeline and revenue (where possible) via CRM + analytics.

**Requirements:**
- Content calendar view and editing.
- Ability to label content by theme, ICP, and intent level.
- Closed-loop feedback from performance back into ideation ("topics that lead to pipeline").

### 6.3 GTM Strategy & Diagnostics

**Capabilities:**
- Diagnose funnel bottlenecks (e.g., many replies but few meetings).
- Suggest specific tactics to fix issues (e.g., new follow-up approach, new CTA).
- Run simulations of strategy changes (channel shifts, ICP pivots).
- Generate and maintain a living "GTM plan" that links to real campaigns.

### 6.4 Team & Collaboration

**For multi-seat accounts:**
- Team-wide ICP and messaging standards.
- Shared learnings and performance benchmarks.
- Deduplication of prospect outreach across agents.
- Manager approval flows and visibility.

## 7. Marketplace & Extensibility

### 7.1 Skill Types

- **Native skills** — Deep, first-party support (LinkedIn outreach, cold email, enrichment, content engine, CRM sync).
- **Marketplace skills** — Pluggable skills for specific tools/workflows (HubSpot, Webflow, Buffer, Surfer SEO, etc.).
- **Custom/self-created skills** — Agent-built workflows for one user that can later be templatized.

### 7.2 Marketplace UX

"Skills" tab with:
- Installed skills.
- Recommended skills based on current workflows and tools.
- Browse/search with filters (channel, function, ICP use cases).

Each skill page shows:
- What it does.
- How it appears in the UI (cards, commands, triggers).
- Example use cases.
- Impact stats aggregated from anonymized usage.

## 8. Human-in-the-Loop, Trust & Safety

### 8.1 Approval System

**Granular controls per campaign and channel:**
- Require approval for: first touches, high-value segments, new channels, or everything.
- Auto-approve for: follow-ups, low-risk segments.

**UX:**
- In-chat approvals ("approve all," "approve 5 samples then generalize").
- Web queue with batch actions.
- Mobile-friendly swipes and one-taps.

### 8.2 Reasoning Transparency

- For each non-trivial action (target selection, message angle, campaign choice), store a human-readable explanation (why, data used, alternatives considered).
- Let users mark reasoning as "good" or "off" to train behavior.

### 8.3 Compliance & Guardrails

- Respect channel rate limits and platform norms (especially LinkedIn, email).
- Content linting for legal/compliance risk and brand voice misalignments.
- Do-not-contact lists and unsubscribe handling.
- Full audit history of actions (who, what, when, why).

## 9. UX & Design Principles

Based on SaaS UX and AI-driven UX best practices:

1. **Conversation first, UI supports.**
   Everything should be doable via natural language, with UI elements surfacing as suggestions, confirmations, and visualizations.

2. **Progressive disclosure.**
   Show essential options first, advanced controls on demand. Use checklists and contextual prompts over heavy product tours.

3. **Adaptive interfaces.**
   Layout and emphasis change based on role, stage, and behavior (e.g., founders vs. SDRs; new user vs. power user).

4. **Sentiment-aware interactions.**
   If users repeatedly reject or rewrite content, the agent responds with adjustments and requests for examples to learn from.

5. **Unified mental model across channels.**
   Slack, WhatsApp, web, and mobile all share the same command language and concepts.

## 10. Phased Delivery (High-Level)

### Phase 1 — MVP (GTM Brain Lite)

- Onboarding interview and minimal GTM home.
- Cloud desktop for LinkedIn + 1 enrichment tool + 1 email sender.
- Slack interface + web dashboard.
- Basic approval queue, basic reasoning log.
- Simple content repurposing from blog -> LinkedIn posts.

### Phase 2 — Full Sales + Content Loop

- Full content engine (ideation -> repurpose -> schedule).
- More channels (Twitter/X, newsletter, basic ads).
- Stronger performance attribution and adaptive dashboard.
- Tool marketplace (v1) and a handful of skills.

### Phase 3 — GTM Brain & Architect

- Strategy diagnostics and simulations.
- Multi-seat/team features.
- Advanced sentiment-aware and behavior-aware UX.
- Self-creating tools and community skill marketplace.
