import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { v4 as uuidv4 } from 'uuid';
import { createLogger } from '@gtm/shared';
import * as schema from './schema/index.js';

const logger = createLogger('db-seed');

const DEMO_TENANT_ID = '00000000-0000-0000-0000-000000000001';
const DEMO_USER_ID = '00000000-0000-0000-0000-000000000010';

/**
 * Seeds the database with demo data for development/testing.
 */
async function main(): Promise<void> {
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is required');
    process.exit(1);
  }

  logger.info('Starting database seed');

  const pool = new pg.Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema });

  try {
    // 1. Create demo tenant
    await db.insert(schema.tenants).values({
      id: DEMO_TENANT_ID,
      name: 'Demo Organization',
      clerkOrgId: 'org_demo',
      plan: 'pro',
      settings: {
        approvalMode: 'required_high_cost',
        maxConcurrentRuns: 5,
        monthlyBudgetCents: 50000,
      },
      featureFlags: {
        advancedAnalytics: true,
        campaignAutomation: true,
        semanticMemory: true,
      },
    }).onConflictDoNothing();
    logger.info('Demo tenant created');

    // 2. Create demo user
    await db.insert(schema.users).values({
      id: DEMO_USER_ID,
      tenantId: DEMO_TENANT_ID,
      clerkUserId: 'user_demo',
      email: 'demo@gtmagent.com',
      name: 'Demo User',
      role: 'admin',
    }).onConflictDoNothing();
    logger.info('Demo user created');

    // 3. Create sample integrations
    const integrations = [
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        providerId: 'hubspot',
        status: 'connected' as const,
        credentials: { apiKey: 'demo-hubspot-key' },
      },
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        providerId: 'apollo',
        status: 'connected' as const,
        credentials: { apiKey: 'demo-apollo-key' },
      },
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        providerId: 'email-sender',
        status: 'connected' as const,
        credentials: {
          apiKey: 'demo-sendgrid-key',
          fromEmail: 'agent@demo.com',
          fromName: 'GTM Agent',
        },
      },
    ];

    for (const integration of integrations) {
      await db.insert(schema.integrations).values(integration).onConflictDoNothing();
    }
    logger.info({ count: integrations.length }, 'Sample integrations created');

    // 4. Create sample contacts
    const contacts = [
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        email: 'john.smith@acme.com',
        firstName: 'John',
        lastName: 'Smith',
        title: 'VP of Engineering',
        company: 'Acme Corp',
        leadScore: 85,
      },
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        email: 'jane.doe@techstart.io',
        firstName: 'Jane',
        lastName: 'Doe',
        title: 'CTO',
        company: 'TechStart',
        leadScore: 72,
      },
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        email: 'bob.wilson@enterprise.co',
        firstName: 'Bob',
        lastName: 'Wilson',
        title: 'Head of Sales',
        company: 'Enterprise Co',
        leadScore: 60,
      },
    ];

    for (const contact of contacts) {
      await db.insert(schema.contacts).values(contact).onConflictDoNothing();
    }
    logger.info({ count: contacts.length }, 'Sample contacts created');

    // 5. Create sample companies
    const companies = [
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        name: 'Acme Corp',
        domain: 'acme.com',
        industry: 'Technology',
        size: '500-1000',
        leadScore: 85,
      },
      {
        id: uuidv4(),
        tenantId: DEMO_TENANT_ID,
        name: 'TechStart',
        domain: 'techstart.io',
        industry: 'SaaS',
        size: '50-200',
        leadScore: 72,
      },
    ];

    for (const company of companies) {
      await db.insert(schema.companies).values(company).onConflictDoNothing();
    }
    logger.info({ count: companies.length }, 'Sample companies created');

    // 6. Create a sample playbook
    await db.insert(schema.playbooks).values({
      id: uuidv4(),
      tenantId: DEMO_TENANT_ID,
      name: 'Outbound Prospecting',
      description: 'Find and enrich contacts, then send personalized outreach',
      steps: [
        { action: 'search_contacts', tool: 'apollo', description: 'Find decision-makers' },
        { action: 'enrich_person', tool: 'apollo', description: 'Enrich with latest data' },
        { action: 'create_contact', tool: 'hubspot', description: 'Add to CRM' },
        { action: 'send_email', tool: 'email-sender', description: 'Send intro email' },
      ],
      isSystem: false,
    }).onConflictDoNothing();
    logger.info('Sample playbook created');

    // 7. Seed marketplace listings
    const marketplaceListings = [
      { name: 'HubSpot', slug: 'hubspot', description: 'All-in-one CRM platform for sales, marketing, and service', category: 'crm', pricingTier: 'freemium', compatibilityScore: 5, compatibilityNotes: 'Native integration with full API coverage', websiteUrl: 'https://hubspot.com', tags: ['crm', 'sales', 'marketing'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Salesforce', slug: 'salesforce', description: 'Enterprise CRM platform with extensive customization', category: 'crm', pricingTier: 'paid', compatibilityScore: 4, compatibilityNotes: 'REST API integration available', websiteUrl: 'https://salesforce.com', tags: ['crm', 'enterprise'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Pipedrive', slug: 'pipedrive', description: 'Sales-focused CRM designed for small teams', category: 'crm', pricingTier: 'paid', compatibilityScore: 4, compatibilityNotes: 'Full API coverage for pipeline management', websiteUrl: 'https://pipedrive.com', tags: ['crm', 'sales', 'pipeline'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Close', slug: 'close', description: 'CRM built for inside sales teams', category: 'crm', pricingTier: 'paid', compatibilityScore: 3, compatibilityNotes: 'API integration for contacts and sequences', websiteUrl: 'https://close.com', tags: ['crm', 'sales'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Apollo', slug: 'apollo', description: 'Sales intelligence and engagement platform', category: 'enrichment', pricingTier: 'freemium', compatibilityScore: 5, compatibilityNotes: 'Native integration with search and enrichment', websiteUrl: 'https://apollo.io', tags: ['enrichment', 'prospecting'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Clay', slug: 'clay', description: 'Data enrichment and outreach automation', category: 'enrichment', pricingTier: 'paid', compatibilityScore: 4, compatibilityNotes: 'Waterfall enrichment via API', websiteUrl: 'https://clay.com', tags: ['enrichment', 'automation'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'ZoomInfo', slug: 'zoominfo', description: 'B2B contact and company intelligence', category: 'enrichment', pricingTier: 'enterprise', compatibilityScore: 3, compatibilityNotes: 'API access on enterprise plans', websiteUrl: 'https://zoominfo.com', tags: ['enrichment', 'data'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Clearbit', slug: 'clearbit', description: 'Real-time data enrichment and lead scoring', category: 'enrichment', pricingTier: 'paid', compatibilityScore: 3, compatibilityNotes: 'Enrichment API integration', websiteUrl: 'https://clearbit.com', tags: ['enrichment', 'scoring'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'SendGrid', slug: 'sendgrid', description: 'Transactional and marketing email delivery', category: 'email', pricingTier: 'freemium', compatibilityScore: 5, compatibilityNotes: 'Native email sending integration', websiteUrl: 'https://sendgrid.com', tags: ['email', 'delivery'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Mailchimp', slug: 'mailchimp', description: 'Email marketing and automation platform', category: 'email', pricingTier: 'freemium', compatibilityScore: 3, compatibilityNotes: 'Campaign and list management via API', websiteUrl: 'https://mailchimp.com', tags: ['email', 'marketing'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Mailgun', slug: 'mailgun', description: 'Email API for developers', category: 'email', pricingTier: 'paid', compatibilityScore: 4, compatibilityNotes: 'Full email sending and tracking API', websiteUrl: 'https://mailgun.com', tags: ['email', 'api'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'LinkedIn Sales Navigator', slug: 'linkedin-sales-nav', description: 'Advanced LinkedIn prospecting tool', category: 'linkedin', pricingTier: 'paid', compatibilityScore: 4, compatibilityNotes: 'Browser-based automation via OpenClaw', websiteUrl: 'https://linkedin.com/sales', tags: ['linkedin', 'prospecting'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'PhantomBuster', slug: 'phantombuster', description: 'LinkedIn and social media automation', category: 'linkedin', pricingTier: 'paid', compatibilityScore: 3, compatibilityNotes: 'API-based LinkedIn actions', websiteUrl: 'https://phantombuster.com', tags: ['linkedin', 'automation'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Calendly', slug: 'calendly', description: 'Meeting scheduling automation', category: 'scheduling', pricingTier: 'freemium', compatibilityScore: 4, compatibilityNotes: 'Scheduling link generation and management', websiteUrl: 'https://calendly.com', tags: ['scheduling', 'meetings'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'SavvyCal', slug: 'savvycal', description: 'Collaborative scheduling for busy teams', category: 'scheduling', pricingTier: 'paid', compatibilityScore: 3, compatibilityNotes: 'API-based scheduling', websiteUrl: 'https://savvycal.com', tags: ['scheduling'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'PostHog', slug: 'posthog', description: 'Open-source product analytics', category: 'analytics', pricingTier: 'freemium', compatibilityScore: 4, compatibilityNotes: 'Event tracking and analytics API', websiteUrl: 'https://posthog.com', tags: ['analytics', 'product'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Mixpanel', slug: 'mixpanel', description: 'Product analytics for user behavior', category: 'analytics', pricingTier: 'freemium', compatibilityScore: 3, compatibilityNotes: 'Analytics querying via API', websiteUrl: 'https://mixpanel.com', tags: ['analytics'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Buffer', slug: 'buffer', description: 'Social media scheduling and publishing', category: 'content', pricingTier: 'freemium', compatibilityScore: 3, compatibilityNotes: 'Post scheduling via API', websiteUrl: 'https://buffer.com', tags: ['content', 'social'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Slack', slug: 'slack', description: 'Team communication and collaboration', category: 'communication', pricingTier: 'freemium', compatibilityScore: 5, compatibilityNotes: 'Native messaging channel via OpenClaw', websiteUrl: 'https://slack.com', tags: ['communication', 'messaging'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
      { name: 'Intercom', slug: 'intercom', description: 'Customer messaging and support platform', category: 'communication', pricingTier: 'paid', compatibilityScore: 3, compatibilityNotes: 'Messaging and contact API', websiteUrl: 'https://intercom.com', tags: ['communication', 'support'], isActive: true, logoUrl: null, affiliateUrl: null, linkedSkillId: null },
    ];

    for (const listing of marketplaceListings) {
      await db.insert(schema.marketplaceListings).values(listing).onConflictDoNothing();
    }
    logger.info({ count: marketplaceListings.length }, 'Marketplace listings seeded');

    // 8. Seed official skills
    const officialSkills = [
      { name: 'Outbound Prospecting', slug: 'outbound-prospecting', description: 'Find, enrich, and reach out to prospects automatically', category: 'outbound', creator: 'official', version: 1, openclawToolName: 'gtm_outbound_prospect', isPublished: true, tags: ['prospecting', 'outbound'] },
      { name: 'Content Repurposing', slug: 'content-repurposing', description: 'Transform content across formats — blog to LinkedIn, podcast to thread', category: 'content', creator: 'official', version: 1, openclawToolName: 'gtm_repurpose_content', isPublished: true, tags: ['content', 'repurposing'] },
      { name: 'LinkedIn Outreach', slug: 'linkedin-outreach', description: 'Automated LinkedIn connection requests and follow-ups', category: 'outbound', creator: 'official', version: 1, openclawToolName: 'gtm_linkedin_outreach', isPublished: true, tags: ['linkedin', 'outreach'] },
      { name: 'Meeting Scheduler', slug: 'meeting-scheduler', description: 'Intelligently schedule meetings based on availability and priority', category: 'operations', creator: 'official', version: 1, openclawToolName: 'gtm_schedule_meeting', isPublished: true, tags: ['scheduling', 'meetings'] },
      { name: 'Pipeline Review', slug: 'pipeline-review', description: 'Daily pipeline health check with deal risk scoring', category: 'intelligence', creator: 'official', version: 1, openclawToolName: 'gtm_pipeline_review', isPublished: true, tags: ['pipeline', 'analytics'] },
      { name: 'Weekly Report', slug: 'weekly-report', description: 'Comprehensive weekly GTM performance report', category: 'intelligence', creator: 'official', version: 1, openclawToolName: 'gtm_weekly_report', isPublished: true, tags: ['reporting', 'analytics'] },
    ];

    for (const skill of officialSkills) {
      await db.insert(schema.skills).values({
        ...skill,
        installCount: 0,
        averageRating: '0',
        config: {},
        creatorTenantId: null,
      }).onConflictDoNothing();
    }
    logger.info({ count: officialSkills.length }, 'Official skills seeded');

    // 9. Seed user tools (30+ entries across categories)
    const userToolEntries = [
      // Design
      { tenantId: DEMO_TENANT_ID, toolName: 'Canva', toolUrl: 'https://canva.com', toolCategory: 'design', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Used for social media graphics and presentations' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Figma', toolUrl: 'https://figma.com', toolCategory: 'design', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Design mockups and prototypes' },
      // Documents
      { tenantId: DEMO_TENANT_ID, toolName: 'Google Docs', toolUrl: 'https://docs.google.com', toolCategory: 'documents', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Proposals, briefs, and internal docs' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Notion', toolUrl: 'https://notion.so', toolCategory: 'documents', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Knowledge base and wiki' },
      // Spreadsheets
      { tenantId: DEMO_TENANT_ID, toolName: 'Google Sheets', toolUrl: 'https://sheets.google.com', toolCategory: 'spreadsheets', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Tracking lists and reporting' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Airtable', toolUrl: 'https://airtable.com', toolCategory: 'spreadsheets', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Campaign tracking and content calendar' },
      // CMS
      { tenantId: DEMO_TENANT_ID, toolName: 'WordPress', toolUrl: 'https://wordpress.com', toolCategory: 'cms', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Blog and landing pages' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Webflow', toolUrl: 'https://webflow.com', toolCategory: 'cms', accessStatus: 'credentials_needed', agentProficiency: 'learning', usageFrequency: 'monthly', addedBy: 'onboarding', notes: 'Marketing site builder' },
      // Social scheduler
      { tenantId: DEMO_TENANT_ID, toolName: 'Buffer', toolUrl: 'https://buffer.com', toolCategory: 'social_scheduler', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Social media scheduling and analytics' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Hootsuite', toolUrl: 'https://hootsuite.com', toolCategory: 'social_scheduler', accessStatus: 'credentials_needed', agentProficiency: 'learning', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Enterprise social management' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Later', toolUrl: 'https://later.com', toolCategory: 'social_scheduler', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Visual social planning and scheduling' },
      // Email marketing
      { tenantId: DEMO_TENANT_ID, toolName: 'Mailchimp', toolUrl: 'https://mailchimp.com', toolCategory: 'email_marketing', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Newsletter and email campaigns' },
      { tenantId: DEMO_TENANT_ID, toolName: 'ConvertKit', toolUrl: 'https://convertkit.com', toolCategory: 'email_marketing', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Creator email automation' },
      // CRM
      { tenantId: DEMO_TENANT_ID, toolName: 'HubSpot', toolUrl: 'https://hubspot.com', toolCategory: 'crm', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Primary CRM for deals and contacts' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Pipedrive', toolUrl: 'https://pipedrive.com', toolCategory: 'crm', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Pipeline management and sales tracking' },
      // Analytics
      { tenantId: DEMO_TENANT_ID, toolName: 'PostHog', toolUrl: 'https://posthog.com', toolCategory: 'analytics', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Product analytics and session replays' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Google Analytics', toolUrl: 'https://analytics.google.com', toolCategory: 'analytics', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Website traffic and conversion tracking' },
      // Ads
      { tenantId: DEMO_TENANT_ID, toolName: 'Meta Ads', toolUrl: 'https://business.facebook.com', toolCategory: 'ads', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Facebook and Instagram advertising' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Google Ads', toolUrl: 'https://ads.google.com', toolCategory: 'ads', accessStatus: 'active', agentProficiency: 'learning', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Search and display advertising' },
      // Payments
      { tenantId: DEMO_TENANT_ID, toolName: 'Stripe', toolUrl: 'https://stripe.com', toolCategory: 'payments', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Payment processing and subscription billing' },
      { tenantId: DEMO_TENANT_ID, toolName: 'PayPal', toolUrl: 'https://paypal.com', toolCategory: 'payments', accessStatus: 'credentials_needed', agentProficiency: 'struggling', usageFrequency: 'monthly', addedBy: 'onboarding', notes: 'Alternative payment method' },
      // Video
      { tenantId: DEMO_TENANT_ID, toolName: 'Loom', toolUrl: 'https://loom.com', toolCategory: 'video', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Async video messaging for prospects' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Descript', toolUrl: 'https://descript.com', toolCategory: 'video', accessStatus: 'active', agentProficiency: 'learning', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Video and podcast editing' },
      // Project management
      { tenantId: DEMO_TENANT_ID, toolName: 'Asana', toolUrl: 'https://asana.com', toolCategory: 'project_management', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Project tracking and team tasks' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Linear', toolUrl: 'https://linear.app', toolCategory: 'project_management', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Engineering issue tracking' },
      // Calendar
      { tenantId: DEMO_TENANT_ID, toolName: 'Calendly', toolUrl: 'https://calendly.com', toolCategory: 'calendar', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Meeting scheduling for demos and calls' },
      // Communication
      { tenantId: DEMO_TENANT_ID, toolName: 'Slack', toolUrl: 'https://slack.com', toolCategory: 'communication', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'Team communication and notifications' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Discord', toolUrl: 'https://discord.com', toolCategory: 'communication', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Community engagement and support' },
      // Storage
      { tenantId: DEMO_TENANT_ID, toolName: 'Google Drive', toolUrl: 'https://drive.google.com', toolCategory: 'storage', accessStatus: 'active', agentProficiency: 'expert', usageFrequency: 'daily', addedBy: 'onboarding', notes: 'File storage and collaboration' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Dropbox', toolUrl: 'https://dropbox.com', toolCategory: 'storage', accessStatus: 'credentials_needed', agentProficiency: 'comfortable', usageFrequency: 'monthly', addedBy: 'onboarding', notes: 'File sharing with external partners' },
      // Automation
      { tenantId: DEMO_TENANT_ID, toolName: 'Zapier', toolUrl: 'https://zapier.com', toolCategory: 'automation', accessStatus: 'active', agentProficiency: 'comfortable', usageFrequency: 'weekly', addedBy: 'onboarding', notes: 'Workflow automation between tools' },
      { tenantId: DEMO_TENANT_ID, toolName: 'Make', toolUrl: 'https://make.com', toolCategory: 'automation', accessStatus: 'active', agentProficiency: 'learning', usageFrequency: 'monthly', addedBy: 'onboarding', notes: 'Complex multi-step automations' },
    ];

    for (const tool of userToolEntries) {
      await db.insert(schema.userTools).values(tool).onConflictDoNothing();
    }
    logger.info({ count: userToolEntries.length }, 'User tools seeded');

    // 10. Seed monitoring watches
    const watchRows = await db.insert(schema.monitoringWatches).values([
      {
        tenantId: DEMO_TENANT_ID,
        watchType: 'competitor_pricing',
        targetUrl: 'https://competitorcrm.io/pricing',
        targetDescription: 'Monitor competitor pricing page changes',
        checkFrequency: 'daily',
        status: 'active',
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchType: 'news_mention',
        targetUrl: 'https://news.ycombinator.com',
        targetDescription: 'Track brand mentions in tech news',
        checkFrequency: 'hourly',
        status: 'active',
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchType: 'job_posting',
        targetUrl: 'https://acmecorp.com/careers',
        targetDescription: 'Watch for new sales roles at target accounts',
        checkFrequency: 'daily',
        status: 'active',
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchType: 'social_mention',
        targetUrl: 'https://x.com/search?q=SalesParrot',
        targetDescription: 'Monitor Twitter/X for product mentions',
        checkFrequency: 'hourly',
        status: 'active',
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchType: 'website_change',
        targetUrl: 'https://competitorcrm.io/features',
        targetDescription: 'Check competitor feature page for changes',
        checkFrequency: 'weekly',
        status: 'active',
      },
    ]).returning({ id: schema.monitoringWatches.id });
    logger.info({ count: watchRows.length }, 'Monitoring watches seeded');

    // 11. Seed monitoring alerts (linked to watches)
    const monitoringAlertEntries = [
      {
        tenantId: DEMO_TENANT_ID,
        watchId: watchRows[0].id,
        alertText: 'Competitor lowered pricing by 20% on their Pro plan',
        evidenceUrl: 'https://competitorcrm.io/pricing',
        severity: 'high',
        acknowledged: false,
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchId: watchRows[1].id,
        alertText: 'Brand mentioned in TechCrunch article: "Top 10 AI Sales Tools for 2026"',
        evidenceUrl: 'https://techcrunch.com/2026/02/15/top-ai-sales-tools',
        severity: 'medium',
        acknowledged: false,
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchId: watchRows[2].id,
        alertText: '3 new SDR positions posted at Acme Corp — potential expansion signal',
        evidenceUrl: 'https://acmecorp.com/careers?dept=sales',
        severity: 'medium',
        acknowledged: true,
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchId: watchRows[3].id,
        alertText: 'Viral tweet mentioning SalesParrot — 2.4K impressions in 6 hours',
        evidenceUrl: 'https://x.com/saasfounder42/status/1234567890',
        severity: 'low',
        acknowledged: false,
      },
      {
        tenantId: DEMO_TENANT_ID,
        watchId: watchRows[4].id,
        alertText: 'Competitor added new AI-powered pipeline feature to their feature page',
        evidenceUrl: 'https://competitorcrm.io/features#ai-pipeline',
        severity: 'high',
        acknowledged: false,
      },
    ];

    for (const alert of monitoringAlertEntries) {
      await db.insert(schema.monitoringAlerts).values(alert).onConflictDoNothing();
    }
    logger.info({ count: monitoringAlertEntries.length }, 'Monitoring alerts seeded');

    console.log('\nSeed complete. Demo data:');
    console.log(`  Tenant: ${DEMO_TENANT_ID}`);
    console.log(`  User: demo@gtmagent.com (admin)`);
    console.log(`  Integrations: HubSpot, Apollo, Email`);
    console.log(`  Contacts: 3 sample contacts`);
    console.log(`  Companies: 2 sample companies`);
    console.log(`  Playbooks: 1 outbound prospecting playbook`);
    console.log(`  Marketplace Listings: ${marketplaceListings.length} tools`);
    console.log(`  Skills: ${officialSkills.length} official skills`);
    console.log(`  User Tools: ${userToolEntries.length} tools across categories`);
    console.log(`  Monitoring Watches: ${watchRows.length} active watches`);
    console.log(`  Monitoring Alerts: ${monitoringAlertEntries.length} alerts`);
  } catch (error) {
    logger.fatal({ error }, 'Seed failed');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
