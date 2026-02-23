export type ComputePlanTier = 'free' | 'starter' | 'growth' | 'team' | 'enterprise';

export interface ComputePlanPricing {
  tier: ComputePlanTier;
  name: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  description: string;
  hoursPerDay: number;
  maxConcurrentSessions: number;
  perSeat: boolean;
  highlight?: boolean;
}

export const COMPUTE_PLAN_PRICING: ComputePlanPricing[] = [
  {
    tier: 'free',
    name: 'Free',
    monthlyPriceCents: 0,
    annualPriceCents: 0,
    description: '30 min/day. Try the agent for free.',
    hoursPerDay: 0.5,
    maxConcurrentSessions: 1,
    perSeat: false,
  },
  {
    tier: 'starter',
    name: 'Starter',
    monthlyPriceCents: 4900,
    annualPriceCents: 3900,
    description: '2 hrs/day. Perfect for solo founders.',
    hoursPerDay: 2,
    maxConcurrentSessions: 1,
    perSeat: false,
  },
  {
    tier: 'growth',
    name: 'Growth',
    monthlyPriceCents: 14900,
    annualPriceCents: 11900,
    description: '8 hrs/day, 3 concurrent sessions. Full-time agent.',
    hoursPerDay: 8,
    maxConcurrentSessions: 3,
    perSeat: false,
    highlight: true,
  },
  {
    tier: 'team',
    name: 'Team',
    monthlyPriceCents: 24900,
    annualPriceCents: 19900,
    description: '8 hrs/seat/day, 3 sessions/seat. For GTM teams.',
    hoursPerDay: 8,
    maxConcurrentSessions: 3,
    perSeat: true,
  },
  {
    tier: 'enterprise',
    name: 'Enterprise',
    monthlyPriceCents: 0,
    annualPriceCents: 0,
    description: 'Unlimited compute. Dedicated instance, SSO, SLA.',
    hoursPerDay: -1, // unlimited
    maxConcurrentSessions: -1,
    perSeat: true,
  },
];

export interface ComputePlanLimits {
  minutesPerDay: number; // -1 = unlimited
  maxConcurrentSessions: number; // -1 = unlimited
  maxSeats: number; // -1 = unlimited
  maxIntegrations: number;
  maxContacts: number;
  maxSkillInstalls: number;
  features: string[];
}

export const COMPUTE_PLAN_LIMITS: Record<ComputePlanTier, ComputePlanLimits> = {
  free: {
    minutesPerDay: 30,
    maxConcurrentSessions: 1,
    maxSeats: 1,
    maxIntegrations: 3,
    maxContacts: 500,
    maxSkillInstalls: 3,
    features: ['webchat', 'basic_tools', 'marketplace_browse'],
  },
  starter: {
    minutesPerDay: 120,
    maxConcurrentSessions: 1,
    maxSeats: 1,
    maxIntegrations: 10,
    maxContacts: 10_000,
    maxSkillInstalls: 10,
    features: [
      'webchat', 'basic_tools', 'marketplace_browse', 'skill_store',
      'campaigns', 'inbound_leads', 'briefings',
      'custom_api_connectors', 'team_management',
    ],
  },
  growth: {
    minutesPerDay: 480,
    maxConcurrentSessions: 3,
    maxSeats: 5,
    maxIntegrations: 50,
    maxContacts: 100_000,
    maxSkillInstalls: 50,
    features: [
      'webchat', 'slack', 'whatsapp', 'basic_tools',
      'marketplace_browse', 'marketplace_setup', 'skill_store', 'skill_publish',
      'campaigns', 'playbooks', 'inbound_leads', 'briefings', 'analytics',
      'browser_automation', 'custom_api_connectors', 'team_management',
      'custom_tools', 'audit_log',
    ],
  },
  team: {
    minutesPerDay: 480,
    maxConcurrentSessions: 3,
    maxSeats: 25,
    maxIntegrations: -1,
    maxContacts: -1,
    maxSkillInstalls: -1,
    features: [
      'webchat', 'slack', 'whatsapp', 'telegram', 'basic_tools',
      'marketplace_browse', 'marketplace_setup', 'skill_store', 'skill_publish',
      'campaigns', 'playbooks', 'inbound_leads', 'briefings', 'analytics',
      'browser_automation', 'custom_api_connectors', 'team_management',
      'custom_tools', 'audit_log', 'api_keys', 'oauth2_connectors',
    ],
  },
  enterprise: {
    minutesPerDay: -1,
    maxConcurrentSessions: -1,
    maxSeats: -1,
    maxIntegrations: -1,
    maxContacts: -1,
    maxSkillInstalls: -1,
    features: [
      'webchat', 'slack', 'whatsapp', 'telegram', 'discord', 'basic_tools',
      'marketplace_browse', 'marketplace_setup', 'skill_store', 'skill_publish',
      'campaigns', 'playbooks', 'inbound_leads', 'briefings', 'analytics',
      'browser_automation', 'custom_api_connectors', 'team_management',
      'custom_tools', 'audit_log', 'api_keys', 'oauth2_connectors',
      'custom_models', 'sso', 'dedicated_instance', 'priority_support', 'sla',
    ],
  },
};

export type ComputeSessionStatus = 'active' | 'paused' | 'completed' | 'overage';

export interface ComputeSession {
  id: string;
  tenantId: string;
  sessionType: 'desktop' | 'browser';
  openclawSessionId: string;
  startedAt: Date;
  endedAt: Date | null;
  activeMinutes: number;
  status: ComputeSessionStatus;
}

export interface DailyComputeUsage {
  id: string;
  tenantId: string;
  date: string; // YYYY-MM-DD
  totalMinutes: number;
  limitMinutes: number;
  sessionsCount: number;
  peakConcurrent: number;
  overageMinutes: number;
}
