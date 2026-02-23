export type OnboardingStep = 1 | 2 | 3 | 4 | 5;

export interface IcpSegment {
  name: string;
  description: string;
  priority: 'primary' | 'secondary';
}

export interface IcpDefinition {
  segments: IcpSegment[];
  industries: string[];
  companySize: string;
  titles: string[];
  geography: string[];
  summary: string;
}

export interface RiskProfile {
  aggressiveness: number; // 1-5 scale
  approveFirstTouches: boolean;
  approveVipContacts: boolean;
  approveNewChannels: boolean;
}

export interface DailyCaps {
  emailSendCap: number;
  connectionCap: number;
}

export interface ApprovalRules {
  requireApprovalFor: string[];
  autoApproveFor: string[];
}

export interface OnboardingGoal {
  description: string;
  metric?: string;
  target?: number;
  timeframe?: string;
}

export interface OnboardingState {
  id: string;
  tenantId: string;
  currentStep: OnboardingStep;
  selectedTools: string[];
  icpRaw: string | null;
  icpStructured: IcpDefinition | null;
  goals: OnboardingGoal[];
  voiceSamples: string[];
  voiceStyle: string | null;
  riskProfile: RiskProfile;
  approvalRules: ApprovalRules;
  dailyCaps: DailyCaps;
  primaryChannel: string | null;
  secondaryChannels: string[];
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
