export type MessageChannel = 'email' | 'linkedin_dm' | 'whatsapp' | 'twitter_dm' | 'sms';

export type MessageDirection = 'outbound' | 'inbound';

export type MessageStatus = 'draft' | 'sent' | 'delivered' | 'opened' | 'replied' | 'bounced';

export const MESSAGE_CHANNELS: MessageChannel[] = [
  'email', 'linkedin_dm', 'whatsapp', 'twitter_dm', 'sms',
];

export const MESSAGE_STATUSES: MessageStatus[] = [
  'draft', 'sent', 'delivered', 'opened', 'replied', 'bounced',
];

export interface Message {
  id: string;
  tenantId: string;
  contactId: string | null;
  campaignId: string | null;
  channel: MessageChannel;
  direction: MessageDirection;
  content: string;
  subject: string | null;
  status: MessageStatus;
  sentAt: string | null;
  openedAt: string | null;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
