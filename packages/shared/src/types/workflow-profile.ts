export interface WorkflowProfile {
  id: string;
  tenantId: string;

  /** How the user finds prospects (LinkedIn, referrals, cold lists, inbound only, etc.) */
  prospectingMethods: string[];

  /** How the user does outreach */
  outreachStyle: {
    channels: string[];
    tone: string;
    cadencePreference: string;
    templates: string[];
  };

  /** How the user handles inbound leads */
  inboundHandling: {
    responseTime: string;
    qualificationCriteria: string;
    autoRespond: boolean;
  };

  /** How the user tracks their pipeline */
  pipelineTracking: {
    tool: string | null;
    stages: string[];
    notes: string;
  };

  /** Content creation habits */
  contentHabits: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'rarely' | 'never';
    platforms: string[];
    topics: string[];
    style: string;
  };

  /** Meeting scheduling preferences */
  meetingScheduling: {
    tool: string | null;
    availabilityLink: string | null;
    preferences: string;
  };

  /** Communication and notification preferences */
  communicationPreferences: {
    primaryChannel: string;
    secondaryChannels: string[];
    notificationFrequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
    briefingTime: string;
    approvalStyle: 'realtime' | 'batch';
  };

  /** Voice and tone profile learned from user's writing */
  voiceProfile: {
    tone: string;
    formality: 'casual' | 'professional' | 'formal';
    useEmoji: boolean;
    greetingStyle: string;
    industryJargon: boolean;
    samples: string[];
  };

  /** Key metrics the user cares about (drives dashboard) */
  keyMetrics: string[];

  /** Current autonomy level: how much the agent can do independently */
  autonomyLevel: 'supervised' | 'semi_autonomous' | 'autonomous';

  /** Auto-generated dashboard configuration based on profile */
  dashboardConfig: {
    showContentCard: boolean;
    showInboundCard: boolean;
    showPipelineCard: boolean;
    showLinkedInCard: boolean;
    showEmailCard: boolean;
    showCalendarCard: boolean;
    priorityMetrics: string[];
  };

  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export type WorkflowProfileChangeSource = 'onboarding' | 'agent_observation' | 'user_manual';

export interface WorkflowProfileChange {
  id: string;
  tenantId: string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  changedBy: WorkflowProfileChangeSource;
  changedAt: Date;
}
