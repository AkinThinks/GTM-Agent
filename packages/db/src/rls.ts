export const RLS_SETUP_SQL = `
-- Enable RLS on all tenant-scoped tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_run_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE playbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE briefings ENABLE ROW LEVEL SECURITY;
ALTER TABLE signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline_stages ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for tenant isolation
CREATE POLICY tenant_isolation_users ON users
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_integrations ON integrations
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_contacts ON contacts
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_companies ON companies
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_agent_runs ON agent_runs
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_agent_run_steps ON agent_run_steps
  USING (run_id IN (
    SELECT id FROM agent_runs
    WHERE tenant_id::text = current_setting('app.tenant_id', true)
  ));

CREATE POLICY tenant_isolation_campaigns ON campaigns
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_campaign_steps ON campaign_steps
  USING (campaign_id IN (
    SELECT id FROM campaigns
    WHERE tenant_id::text = current_setting('app.tenant_id', true)
  ));

CREATE POLICY tenant_isolation_playbooks ON playbooks
  USING (
    tenant_id IS NULL  -- system playbooks visible to all
    OR tenant_id::text = current_setting('app.tenant_id', true)
  );

CREATE POLICY tenant_isolation_embeddings ON embeddings
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_conversation_messages ON conversation_messages
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_onboarding_state ON onboarding_state
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_approvals ON approvals
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_briefings ON briefings
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_signals ON signals
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_pipeline_stages ON pipeline_stages
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 2: Marketplace (reviews, recommendations, setup_sessions are tenant-scoped; listings are global)
ALTER TABLE marketplace_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketplace_setup_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_marketplace_reviews ON marketplace_reviews
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_marketplace_recommendations ON marketplace_recommendations
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_marketplace_setup_sessions ON marketplace_setup_sessions
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 2: Skill Store (skills are global like playbooks; installations and reviews are tenant-scoped)
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_installations ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_skills ON skills
  USING (
    creator_tenant_id IS NULL
    OR creator_tenant_id::text = current_setting('app.tenant_id', true)
    OR is_published = true
  );

CREATE POLICY tenant_isolation_skill_installations ON skill_installations
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_skill_reviews ON skill_reviews
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 2: Workflow Profile
ALTER TABLE workflow_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_profile_changes ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_workflow_profiles ON workflow_profiles
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_workflow_profile_changes ON workflow_profile_changes
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 2: Inbound Leads
ALTER TABLE inbound_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitor_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_inbound_leads ON inbound_leads
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_visitor_sessions ON visitor_sessions
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 2: Tool Usage
ALTER TABLE tool_usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE tool_usage_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE tool_usage_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_tool_usage_records ON tool_usage_records
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_tool_usage_thresholds ON tool_usage_thresholds
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_tool_usage_alerts ON tool_usage_alerts
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 2: Compute Sessions
ALTER TABLE compute_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_compute_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_compute_sessions ON compute_sessions
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_daily_compute_usage ON daily_compute_usage
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 2: Briefing Settings
ALTER TABLE briefing_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_briefing_settings ON briefing_settings
  USING (tenant_id::text = current_setting('app.tenant_id', true));

-- Phase 3: Tasks, Activity, Monitoring, Content, Files, User Tools, Messages
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_watches ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_pieces ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE files ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_prospects ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_tasks ON tasks
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_task_updates ON task_updates
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_activity_log ON activity_log
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_monitoring_watches ON monitoring_watches
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_monitoring_alerts ON monitoring_alerts
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_content_pieces ON content_pieces
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_research_reports ON research_reports
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_files ON files
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_user_tools ON user_tools
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_messages ON messages
  USING (tenant_id::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_campaign_prospects ON campaign_prospects
  USING (campaign_id IN (
    SELECT id FROM campaigns
    WHERE tenant_id::text = current_setting('app.tenant_id', true)
  ));

-- Create an application role for RLS
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'gtm_app') THEN
    CREATE ROLE gtm_app LOGIN;
  END IF;
END
$$;

-- Grant permissions to the app role
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO gtm_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO gtm_app;
`;

export const RLS_TEARDOWN_SQL = `
DROP POLICY IF EXISTS tenant_isolation_users ON users;
DROP POLICY IF EXISTS tenant_isolation_integrations ON integrations;
DROP POLICY IF EXISTS tenant_isolation_contacts ON contacts;
DROP POLICY IF EXISTS tenant_isolation_companies ON companies;
DROP POLICY IF EXISTS tenant_isolation_agent_runs ON agent_runs;
DROP POLICY IF EXISTS tenant_isolation_agent_run_steps ON agent_run_steps;
DROP POLICY IF EXISTS tenant_isolation_campaigns ON campaigns;
DROP POLICY IF EXISTS tenant_isolation_campaign_steps ON campaign_steps;
DROP POLICY IF EXISTS tenant_isolation_playbooks ON playbooks;
DROP POLICY IF EXISTS tenant_isolation_embeddings ON embeddings;
DROP POLICY IF EXISTS tenant_isolation_conversation_messages ON conversation_messages;
DROP POLICY IF EXISTS tenant_isolation_onboarding_state ON onboarding_state;
DROP POLICY IF EXISTS tenant_isolation_approvals ON approvals;
DROP POLICY IF EXISTS tenant_isolation_briefings ON briefings;
DROP POLICY IF EXISTS tenant_isolation_signals ON signals;
DROP POLICY IF EXISTS tenant_isolation_pipeline_stages ON pipeline_stages;
DROP POLICY IF EXISTS tenant_isolation_marketplace_reviews ON marketplace_reviews;
DROP POLICY IF EXISTS tenant_isolation_marketplace_recommendations ON marketplace_recommendations;
DROP POLICY IF EXISTS tenant_isolation_marketplace_setup_sessions ON marketplace_setup_sessions;
DROP POLICY IF EXISTS tenant_isolation_skills ON skills;
DROP POLICY IF EXISTS tenant_isolation_skill_installations ON skill_installations;
DROP POLICY IF EXISTS tenant_isolation_skill_reviews ON skill_reviews;
DROP POLICY IF EXISTS tenant_isolation_workflow_profiles ON workflow_profiles;
DROP POLICY IF EXISTS tenant_isolation_workflow_profile_changes ON workflow_profile_changes;
DROP POLICY IF EXISTS tenant_isolation_inbound_leads ON inbound_leads;
DROP POLICY IF EXISTS tenant_isolation_visitor_sessions ON visitor_sessions;
DROP POLICY IF EXISTS tenant_isolation_tool_usage_records ON tool_usage_records;
DROP POLICY IF EXISTS tenant_isolation_tool_usage_thresholds ON tool_usage_thresholds;
DROP POLICY IF EXISTS tenant_isolation_tool_usage_alerts ON tool_usage_alerts;
DROP POLICY IF EXISTS tenant_isolation_compute_sessions ON compute_sessions;
DROP POLICY IF EXISTS tenant_isolation_daily_compute_usage ON daily_compute_usage;
DROP POLICY IF EXISTS tenant_isolation_briefing_settings ON briefing_settings;
DROP POLICY IF EXISTS tenant_isolation_tasks ON tasks;
DROP POLICY IF EXISTS tenant_isolation_task_updates ON task_updates;
DROP POLICY IF EXISTS tenant_isolation_activity_log ON activity_log;
DROP POLICY IF EXISTS tenant_isolation_monitoring_watches ON monitoring_watches;
DROP POLICY IF EXISTS tenant_isolation_monitoring_alerts ON monitoring_alerts;
DROP POLICY IF EXISTS tenant_isolation_content_pieces ON content_pieces;
DROP POLICY IF EXISTS tenant_isolation_research_reports ON research_reports;
DROP POLICY IF EXISTS tenant_isolation_files ON files;
DROP POLICY IF EXISTS tenant_isolation_user_tools ON user_tools;
DROP POLICY IF EXISTS tenant_isolation_messages ON messages;
DROP POLICY IF EXISTS tenant_isolation_campaign_prospects ON campaign_prospects;
`;
