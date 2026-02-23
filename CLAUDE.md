# SalesParrot GTM Agent

## What This Is

SalesParrot is an **AI employee for sales and marketing** — an autonomous agent that logs into your real tools (HubSpot, Apollo, Canva, LinkedIn, Mailchimp, etc.) via browser automation and does the actual work: finding leads, writing content, running campaigns, and managing your pipeline. Powered by OpenClaw.

**Vision:** Give every founder and revenue team a tireless AI worker that operates their entire sales and marketing stack — no integrations to build, no APIs to connect. It uses your tools the same way you do.

## Full PRD

The complete Product Requirements Document is at `docs/PRD.md`. Read it for full context on:
- Product vision and positioning
- Target personas (solo B2B founder, GTM team lead, marketing operator)
- Core product concept (GTM operating system embodied as an agent)
- Modes of operation (Operator, Strategist, Architect, Advisor)
- User experience end-to-end (onboarding, daily briefings, adaptive dashboard)
- Functional requirements (sales automation, content & marketing, strategy & diagnostics)
- Marketplace & extensibility (native skills, marketplace skills, custom skills)
- Human-in-the-loop, trust & safety
- Phased delivery plan

## Key Product Principles

1. **Messaging first.** WhatsApp and Telegram are the primary interface. Dashboard is for reviewing results and approvals.
2. **Agent does the work.** Users don't create campaigns/content manually. The agent proposes, user approves.
3. **Real tools, real browsers.** OpenClaw browser automation, not API wrappers. Works with any tool that has a URL.
4. **Proactive, not reactive.** Agent starts working before the user asks — auto-researches company, finds leads, drafts outreach.
5. **One-click start.** Sign up → agent researches your company → first results in 5 minutes. No setup wizard.

## Brand & Design

- **Primary color:** Teal `#14B8A6` (hover: `#0D9488`) — NO orange
- **Text:** Navy `#1E293B` (primary), `#64748B` (secondary), `#94A3B8` (muted)
- **Backgrounds:** White `#FFFFFF` (main), `#F8FAFC` (alternating sections), `#F0FDFA` (hero tint)
- **Accent colors:** Sky blue `#0EA5E9`, Indigo `#6366F1`, Purple `#A78BFA`
- **Gradient text:** Teal -> Sky blue -> Indigo
- **Font:** Plus Jakarta Sans for headings, system sans-serif for body
- **Marketing pages:** Light/white theme
- **Dashboard:** Dark navy theme (`#0C0F1D` background)
- **Logo assets:** `public/images/logo.png` (SalesParrot), `public/images/openclaw-avatar.png` (OpenClaw)
- **Integration logos:** `public/images/logos/` (hubspot, salesforce, linkedin, clay, pipedrive, zapier)

## Tech Stack

- **Monorepo:** pnpm + Turborepo
- **Web app:** Next.js 15, React 19, Tailwind CSS, tRPC, Clerk auth
- **Agent:** LangGraph, Temporal workflows
- **Database:** PostgreSQL with pgvector
- **Messaging:** Slack, WhatsApp, Telegram, Discord, WebChat via OpenClaw
- **Infrastructure:** AWS (Terraform), Helm charts, GitHub Actions CI/CD

## Project Structure

```
apps/
  web/              — Next.js frontend (marketing + dashboard)
  agent-worker/     — Agent execution worker
  temporal-worker/  — Temporal workflow worker
  slack-bot/        — Slack bot integration
packages/
  shared/           — Shared types and utilities
  tool-integrations/ — CRM, enrichment, email provider integrations
  agent-core/       — Graph nodes, edges, LLM configuration
docs/
  PRD.md            — Full product requirements document
```

## Landing Page Messaging

- **Hero:** "It uses your tools. It does your work."
- **Sub:** One AI employee that logs into your sales and marketing tools and does the work — finding leads, creating content, running campaigns.
- **Tool showcase:** 50+ tools across 10 categories (CRM, Lead Intelligence, Design, Video, Social, Email, Content, Ads, Analytics, Scheduling)
- **Scenarios:** Full Product Launch (9 tools), Competitor Takedown (8 tools), Weekly Content Machine (8 tools)
- **Pricing anchor:** "A marketing hire costs $5,000+/mo. Your AI starts at $99."

## Context Preservation Rules

When context window fills up or conversation is cleared, always read this file and `docs/PRD.md` first. Here is the current build state:

### Architecture
- **OpenClaw is the agent runtime.** Each user gets an OpenClaw agent with GTM tools via plugin.
- **WhatsApp/Telegram are the primary user interface.** Dashboard is the results/approval layer.
- **Next.js web app is the management/onboarding/dashboard layer** — NOT an agent execution layer.
- **Command bar in dashboard** sends messages to OpenClaw gateway via HTTP/WebSocket.
- **agent-worker** is a dev CLI only, NOT a deployed service.
- **Temporal** is deferred to Phase 2 — only for scheduled background campaigns.

### Backend Status (Complete — do not rebuild)
- `packages/agent-core` — LangGraph pipeline, memory, playbooks, streaming, billing, metering (100%)
- `packages/tool-integrations` — HubSpot, Apollo, SendGrid, Composio adapter (100%)
- `packages/db` — 25+ tables, Drizzle ORM, pgvector, RLS (100%)
- `packages/shared` — Types, utils, logging (100%)
- `packages/openclaw-plugin` — Tool bridge, orchestrator, approval handler (100%)
- `apps/openclaw-gateway` — Config + launcher (100%)
- `apps/temporal-worker` — Campaign workflows (100%, deferred to Phase 2)

### Phase 1 MVP Build Plan
Full plan at `.claude/plans/gleaming-brewing-kernighan.md`. Summary:

**Phase 1a — Data Foundation (Tasks 1-4):** New DB schemas: onboarding_state, approvals, briefings, signals, pipeline_stages + shared types + migration.

**Phase 1b — API Layer (Tasks 5-10):** tRPC routers: onboarding, approvals, campaigns, briefings, signals, pipeline.

**Phase 1c — Core UX (Tasks 11-16):** Command bar + OpenClaw client, Approval queue page, Conversational onboarding rewrite (5-step chat), Dashboard home → GTM Command Center (narrative strip, pipeline flow, channel cards, campaign cards, signal feed), Morning briefing generator, Content repurposing skill.

**Phase 1d — Polish (Tasks 17-20):** Landing page GTM prompt, Dashboard nav restructure, Wire campaigns page to tRPC, Connect approval handler to DB.

### Phase 1 Task Progress (ALL COMPLETE)
All 20 Phase 1 tasks complete except Task 4 (Drizzle migration — needs running Postgres).

### Phase 2 Build Plan
Full plan at `.claude/plans/gleaming-brewing-kernighan.md`. 34 tasks across 6 batches:

**Phase 2a — Shared Types (Tasks 1-4):** marketplace, skill-store, workflow-profile, inbound-lead, tool-usage, compute-billing types.

**Phase 2b — DB Schemas (Tasks 5-8):** ~17 new tables: marketplace (4), skill-store (3), workflow-profile (2), inbound-leads (2), tool-usage (3), compute-sessions (2), briefing-settings (1). 17 RLS policies.

**Phase 2c — Migration (Task 9):** Skipped (needs running Postgres).

**Phase 2d — API Layer (Tasks 10-18):** 6 new tRPC routers (marketplace, skill-store, workflow-profile, tool-usage, compute-billing, inbound-leads), updated briefings + onboarding routers, 3 OpenClaw skills (onboarding, tool-usage-reporter, compute-tracker), 2 public API routes, briefing scheduler.

**Phase 2e — Frontend (Tasks 19-28):** Marketplace browse+detail pages, Skill Store browse+detail+my-skills, Onboarding as OpenClaw chat, Inbound Leads page+detail, Tool Usage monitoring, Compute Billing page with SVG gauge, Workflow Profile+Briefing settings, JS tracker snippet, Recommendation engine.

**Phase 2f — Integration & Polish (Tasks 29-34):** Adaptive dashboard, compute session tracking, nav restructure, landing page update, billing model migration.

### Phase 2 Task Progress (ALL COMPLETE)
All 34 Phase 2 tasks complete except Task 9 (migration — needs running Postgres).

### Phase 3 Build Plan
Full plan at `.claude/plans/gleaming-brewing-kernighan.md`. 28 tasks across 6 batches:

**Phase 3a — Infrastructure (Tasks 1-2):** shadcn/ui setup (coexisting with existing ui.tsx), WebSocket client + useAgentChat hook.

**Phase 3b — Shared Types + DB Schemas (Tasks 3-5):** 7 new type files (task, activity, monitoring, content, file, user-tool, message), 12 new DB tables (tasks, taskUpdates, activityLog, monitoringWatches, monitoringAlerts, contentPieces, researchReports, files, userTools, messages, campaignProspects), workflow-profile JSONB extensions, 11 new RLS policies.

**Phase 3c — Migration (Task 6):** Skipped (needs running Postgres).

**Phase 3d — API Layer + OpenClaw Skills (Tasks 7-18):** 8 new tRPC routers (tasks, activity, monitoring, content, research, files, user-tools, messages), 5 new OpenClaw skill files with 15 tools (activity-logger, task-manager, content-manager, monitoring-agent, prospect-manager).

**Phase 3e — Frontend (Tasks 19-23):** Task Center + detail, Activity Feed, Content Library + detail, Research Library + detail, Monitoring (watches + alerts), Files manager, Briefings history, Agent Chat page, Contact detail page, User Tools stack, Recommendations page.

**Phase 3f — Integration & Polish (Tasks 24-28):** Nav restructured into 6 sections (CORE, SALES, CONTENT, OPERATIONS, DISCOVER, ADMIN), Dashboard summary cards (tasks, activity, monitoring, quick actions), Seed data expansion (32 tools, 5 watches, 5 alerts), Landing page (The Shift comparison + pricing), Typecheck verification.

### Phase 3 Task Progress (ALL COMPLETE)
All 28 Phase 3 tasks complete except Task 6 (migration — needs running Postgres).

### Key Patterns to Follow
- **DB schema:** Follow `packages/db/src/schema/campaigns.ts` (pgTable, UUID PK, tenantId FK, jsonb, indexes)
- **tRPC router:** Follow `apps/web/src/server/routers/agent-runs.ts` (protectedProcedure, Zod, getDb(), drizzle operators)
- **UI components (existing):** Use `apps/web/src/components/ui.tsx` (Button, Card, Badge, Dialog, etc.)
- **UI components (shadcn):** Use `apps/web/src/components/shadcn/` for new pages (Button, Card, Badge, Dialog, Tabs, Select, etc.)
- **OpenClaw skill:** Follow `packages/openclaw-plugin/src/skills/compute-tracker/index.ts` (execute signature: `async (_id: string, params: Record<string, unknown>)`)
- **Dashboard theme:** Dark navy `#0C0F1D`, teal `#14B8A6` primary
- **Dashboard nav:** 6 sections in `apps/web/src/app/dashboard/layout.tsx`
- **LLM calls:** Use `callLLM()` from `packages/agent-core/src/llm/client.ts`
