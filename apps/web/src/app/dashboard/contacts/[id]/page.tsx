'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Mail, Phone, Building2, Linkedin, Calendar,
  User, Tag, Clock, Globe, Hash, MessageSquare, Activity,
  FileText, ExternalLink,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Tabs, Skeleton, EmptyState } from '@/components/ui';

// ─── Helpers ────────────────────────────────────────────────────────

function timeAgo(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getScoreBadgeVariant(score: number): 'success' | 'warning' | 'error' {
  if (score > 80) return 'success';
  if (score > 50) return 'warning';
  return 'error';
}

function getStatusBadgeVariant(
  status: string,
): 'success' | 'warning' | 'error' | 'info' | 'default' {
  switch (status) {
    case 'delivered':
    case 'sent':
      return 'success';
    case 'opened':
      return 'info';
    case 'replied':
      return 'success';
    case 'bounced':
    case 'failed':
      return 'error';
    case 'draft':
      return 'warning';
    default:
      return 'default';
  }
}

function getActivityBadgeVariant(
  type: string,
): 'success' | 'warning' | 'error' | 'info' | 'default' {
  if (type.includes('email') || type.includes('message')) return 'info';
  if (type.includes('call') || type.includes('meeting')) return 'success';
  if (type.includes('error') || type.includes('fail')) return 'error';
  if (type.includes('task') || type.includes('campaign')) return 'warning';
  return 'default';
}

// ─── Tab IDs ────────────────────────────────────────────────────────

const TAB_ITEMS = [
  { id: 'timeline', label: 'Timeline' },
  { id: 'messages', label: 'Messages' },
  { id: 'details', label: 'Details' },
];

// ─── Page Component ─────────────────────────────────────────────────

export default function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [activeTab, setActiveTab] = useState('timeline');

  const contactQuery = trpc.contacts.get.useQuery({ id });
  const activityQuery = trpc.activity.getRecentByContact.useQuery(
    { contactId: id, limit: 30 },
    { enabled: !!id },
  );
  const messagesQuery = trpc.messages.getByContact.useQuery(
    { contactId: id, limit: 50 },
    { enabled: !!id },
  );

  // ─── Loading ────────────────────────────────────────────────────

  if (contactQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-40" />
        <Card>
          <div className="flex items-start gap-4">
            <Skeleton className="w-14 h-14 rounded-full" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-16" />
              </div>
            </div>
          </div>
        </Card>
        <Skeleton className="h-10 w-72" />
        <Card>
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // ─── Not Found ──────────────────────────────────────────────────

  const contact = contactQuery.data;
  if (!contact) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/contacts"
          className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Contacts
        </Link>
        <Card>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <h3 className="text-lg font-semibold mb-2">Contact not found</h3>
            <p className="text-sm text-[var(--muted)]">
              This contact may have been deleted or you don&apos;t have access.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // ─── Data Preparation ──────────────────────────────────────────

  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || 'Unknown';
  const titleCompany = [contact.title, contact.company].filter(Boolean).join(' @ ');
  const tags = (contact.tags ?? []) as string[];
  const customFields = (contact.customFields ?? {}) as Record<string, unknown>;
  const hasCustomFields = Object.keys(customFields).length > 0;

  const activities = activityQuery.data ?? [];
  const contactMessages = messagesQuery.data ?? [];

  // ─── Render ────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/dashboard/contacts"
        className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
      >
        <ArrowLeft size={16} />
        Back to Contacts
      </Link>

      {/* Contact Header Card */}
      <Card>
        <div className="flex flex-col sm:flex-row items-start gap-4">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#14B8A6] to-[#0D9488] flex items-center justify-center text-white text-lg font-bold shrink-0 shadow-lg shadow-[#14B8A6]/20">
            {(contact.firstName?.[0] ?? '').toUpperCase()}
            {(contact.lastName?.[0] ?? '').toUpperCase()}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="text-xl font-bold tracking-tight">{fullName}</h1>
              <Badge variant={getScoreBadgeVariant(contact.leadScore ?? 0)}>
                Score: {contact.leadScore ?? 0}
              </Badge>
            </div>

            {titleCompany && (
              <p className="text-sm text-[var(--muted)] mb-3">{titleCompany}</p>
            )}

            {/* Contact details row */}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {contact.email && (
                <div className="flex items-center gap-1.5 text-[var(--muted)]">
                  <Mail size={14} className="shrink-0" />
                  <a
                    href={`mailto:${contact.email}`}
                    className="hover:text-[var(--primary)] transition-colors"
                  >
                    {contact.email}
                  </a>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-1.5 text-[var(--muted)]">
                  <Phone size={14} className="shrink-0" />
                  <span>{contact.phone}</span>
                </div>
              )}
              {contact.linkedinUrl && (
                <div className="flex items-center gap-1.5 text-[var(--muted)]">
                  <Linkedin size={14} className="shrink-0" />
                  <a
                    href={contact.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--primary)] transition-colors inline-flex items-center gap-1"
                  >
                    LinkedIn
                    <ExternalLink size={10} />
                  </a>
                </div>
              )}
            </div>

            {/* Tags */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {tags.map((tag, i) => (
                  <Badge key={i} variant="default">
                    <Tag size={10} className="mr-1" />
                    {String(tag)}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs tabs={TAB_ITEMS} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab Content */}
      {activeTab === 'timeline' && (
        <TimelineTab activities={activities} isLoading={activityQuery.isLoading} />
      )}
      {activeTab === 'messages' && (
        <MessagesTab messages={contactMessages} isLoading={messagesQuery.isLoading} />
      )}
      {activeTab === 'details' && (
        <DetailsTab contact={contact} customFields={customFields} hasCustomFields={hasCustomFields} />
      )}
    </div>
  );
}

// ─── Timeline Tab ───────────────────────────────────────────────────

interface ActivityItem {
  id: string;
  activityType: string;
  description: string;
  channel: string | null;
  createdAt: Date | string;
  metadata?: unknown;
}

function TimelineTab({
  activities,
  isLoading,
}: {
  activities: ActivityItem[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card>
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (activities.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Activity size={24} />}
          title="No activity yet"
          description="Activity related to this contact will appear here as the agent interacts with them."
        />
      </Card>
    );
  }

  return (
    <Card padding="sm">
      <div className="relative pl-6 border-l-2 border-[var(--card-border)] ml-3 space-y-0">
        {activities.map((activity) => (
          <div key={activity.id} className="relative pb-6 last:pb-0">
            {/* Timeline dot */}
            <div className="absolute -left-[calc(0.75rem+1px)] top-1 w-3 h-3 rounded-full bg-[var(--primary)] border-2 border-[var(--card)]" />

            <div className="pl-4">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant={getActivityBadgeVariant(activity.activityType)}>
                  {activity.activityType.replace(/_/g, ' ')}
                </Badge>
                {activity.channel && (
                  <Badge variant="default">{activity.channel}</Badge>
                )}
                <span className="text-[10px] text-[var(--muted)]">
                  {timeAgo(activity.createdAt)}
                </span>
              </div>
              <p className="text-sm text-[var(--foreground)] leading-relaxed">
                {activity.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ─── Messages Tab ───────────────────────────────────────────────────

interface MessageItem {
  id: string;
  channel: string;
  direction: string;
  content: string;
  subject: string | null;
  status: string;
  sentAt: Date | string | null;
  createdAt: Date | string;
}

function MessagesTab({
  messages,
  isLoading,
}: {
  messages: MessageItem[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (messages.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<MessageSquare size={24} />}
          title="No messages yet"
          description="No messages with this contact yet. Messages will appear here when the agent sends or receives communications."
        />
      </Card>
    );
  }

  return (
    <Card padding="sm">
      <div className="space-y-4 p-2">
        {messages.map((msg) => {
          const isOutbound = msg.direction === 'outbound';
          return (
            <div
              key={msg.id}
              className={`flex ${isOutbound ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  isOutbound
                    ? 'bg-[#14B8A6] text-white rounded-br-md'
                    : 'bg-[var(--card-border)] text-[var(--foreground)] rounded-bl-md'
                }`}
              >
                {/* Subject line */}
                {msg.subject && (
                  <p
                    className={`text-xs font-semibold mb-1 ${
                      isOutbound ? 'text-white/80' : 'text-[var(--muted)]'
                    }`}
                  >
                    {msg.subject}
                  </p>
                )}

                {/* Content */}
                <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                  {msg.content}
                </p>

                {/* Meta row */}
                <div
                  className={`flex flex-wrap items-center gap-2 mt-2 text-[10px] ${
                    isOutbound ? 'text-white/60' : 'text-[var(--muted)]'
                  }`}
                >
                  <Badge
                    variant={isOutbound ? 'info' : 'default'}
                    className="text-[10px] px-1.5 py-0.5"
                  >
                    {msg.channel}
                  </Badge>
                  <Badge
                    variant={getStatusBadgeVariant(msg.status)}
                    className="text-[10px] px-1.5 py-0.5"
                  >
                    {msg.status}
                  </Badge>
                  <span>{timeAgo(msg.sentAt ?? msg.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ─── Details Tab ────────────────────────────────────────────────────

interface ContactData {
  industry?: string | null;
  companySize?: string | null;
  location?: string | null;
  website?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

function DetailsTab({
  contact,
  customFields,
  hasCustomFields,
}: {
  contact: ContactData;
  customFields: Record<string, unknown>;
  hasCustomFields: boolean;
}) {
  return (
    <div className="space-y-6">
      {/* Custom Fields */}
      {hasCustomFields && (
        <Card>
          <h3 className="text-sm font-semibold mb-4 text-[var(--foreground)] flex items-center gap-2">
            <Hash size={14} className="text-[var(--primary)]" />
            Custom Fields
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(customFields).map(([key, value]) => (
              <div
                key={key}
                className="px-4 py-3 rounded-lg bg-white/[0.03] border border-white/[0.06]"
              >
                <p className="text-xs text-[var(--muted)] mb-0.5">
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                </p>
                <p className="text-sm text-[var(--foreground)]">
                  {value === null || value === undefined
                    ? '--'
                    : typeof value === 'object'
                      ? JSON.stringify(value)
                      : String(value)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Company & Location Info */}
      <Card>
        <h3 className="text-sm font-semibold mb-4 text-[var(--foreground)] flex items-center gap-2">
          <FileText size={14} className="text-[var(--primary)]" />
          Additional Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {contact.industry && (
            <div className="flex items-center gap-3">
              <Building2 size={16} className="text-[var(--muted)] shrink-0" />
              <div>
                <p className="text-xs text-[var(--muted)]">Industry</p>
                <p className="text-sm">{contact.industry}</p>
              </div>
            </div>
          )}
          {contact.companySize && (
            <div className="flex items-center gap-3">
              <User size={16} className="text-[var(--muted)] shrink-0" />
              <div>
                <p className="text-xs text-[var(--muted)]">Company Size</p>
                <p className="text-sm">{contact.companySize}</p>
              </div>
            </div>
          )}
          {contact.location && (
            <div className="flex items-center gap-3">
              <Globe size={16} className="text-[var(--muted)] shrink-0" />
              <div>
                <p className="text-xs text-[var(--muted)]">Location</p>
                <p className="text-sm">{contact.location}</p>
              </div>
            </div>
          )}
          {contact.website && (
            <div className="flex items-center gap-3">
              <ExternalLink size={16} className="text-[var(--muted)] shrink-0" />
              <div>
                <p className="text-xs text-[var(--muted)]">Website</p>
                <a
                  href={contact.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[var(--primary)] hover:underline"
                >
                  {contact.website}
                </a>
              </div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <Calendar size={16} className="text-[var(--muted)] shrink-0" />
            <div>
              <p className="text-xs text-[var(--muted)]">Created</p>
              <p className="text-sm">{formatDate(contact.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Clock size={16} className="text-[var(--muted)] shrink-0" />
            <div>
              <p className="text-xs text-[var(--muted)]">Last Updated</p>
              <p className="text-sm">{formatDate(contact.updatedAt)}</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
