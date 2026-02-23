'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Mail, Phone, Building2, Globe, Calendar,
  Send, Clock, Eye,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, Badge, Button, Select, Skeleton, useToast } from '@/components/ui';

function getTierBadgeVariant(tier: string): 'error' | 'warning' | 'info' | 'default' {
  switch (tier) {
    case 'hot': return 'error';
    case 'warm': return 'warning';
    case 'cold': return 'info';
    default: return 'default';
  }
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

const TIER_OPTIONS = [
  { value: 'hot', label: 'Hot' },
  { value: 'warm', label: 'Warm' },
  { value: 'cold', label: 'Cold' },
  { value: 'unqualified', label: 'Unqualified' },
];

export default function InboundLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { toast } = useToast();

  const [selectedTier, setSelectedTier] = useState('');
  const [responseText, setResponseText] = useState('');

  const leadQuery = trpc.inboundLeads.get.useQuery({ id });
  const visitorQuery = trpc.inboundLeads.getVisitorSessions.useQuery(
    { limit: 10, offset: 0 },
    { enabled: !!leadQuery.data?.visitorId },
  );

  const updateQualification = trpc.inboundLeads.updateQualification.useMutation({
    onSuccess: () => {
      toast('success', 'Qualification tier updated');
      leadQuery.refetch();
    },
    onError: () => {
      toast('error', 'Failed to update qualification');
    },
  });

  const respondMutation = trpc.inboundLeads.respond.useMutation({
    onSuccess: () => {
      toast('success', 'Response sent successfully');
      setResponseText('');
      leadQuery.refetch();
    },
    onError: () => {
      toast('error', 'Failed to send response');
    },
  });

  // Loading skeleton
  if (leadQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <Skeleton className="h-5 w-32 mb-4" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <Skeleton className="h-5 w-24 mb-4" />
              <Skeleton className="h-10 w-full mb-3" />
              <Skeleton className="h-10 w-full" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const lead = leadQuery.data;
  if (!lead) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/inbound"
          className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Inbound Leads
        </Link>
        <Card>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <h3 className="text-lg font-semibold mb-2">Lead not found</h3>
            <p className="text-sm text-[var(--muted)]">This lead may have been deleted or you don&apos;t have access.</p>
          </div>
        </Card>
      </div>
    );
  }

  const formData = lead.formData as Record<string, unknown> | null;
  const enrichmentData = lead.enrichmentData as Record<string, unknown> | null;
  const hasEnrichment = enrichmentData && Object.keys(enrichmentData).length > 0;
  const hasFormData = formData && Object.keys(formData).length > 0;

  // Filter visitor sessions for this lead
  const visitorSessions = visitorQuery.data?.sessions?.filter(
    (s) => s.visitorId === lead.visitorId,
  ) ?? [];

  return (
    <div className="space-y-6">
      {/* Back link + header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/dashboard/inbound"
            className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors mb-3"
          >
            <ArrowLeft size={16} />
            Back to Inbound Leads
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">
            {lead.name || 'Unknown Lead'}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <Badge variant={getTierBadgeVariant(lead.qualificationTier)}>
              {lead.qualificationTier}
            </Badge>
            <Badge variant="info">{lead.source}</Badge>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Lead info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact info card */}
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Lead Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <Mail size={16} className="text-[var(--muted)] shrink-0" />
                <div>
                  <p className="text-xs text-[var(--muted)]">Email</p>
                  <p className="text-sm">{lead.email || '--'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Building2 size={16} className="text-[var(--muted)] shrink-0" />
                <div>
                  <p className="text-xs text-[var(--muted)]">Company</p>
                  <p className="text-sm">{lead.company || '--'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone size={16} className="text-[var(--muted)] shrink-0" />
                <div>
                  <p className="text-xs text-[var(--muted)]">Phone</p>
                  <p className="text-sm">{lead.phone || '--'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Globe size={16} className="text-[var(--muted)] shrink-0" />
                <div>
                  <p className="text-xs text-[var(--muted)]">Source</p>
                  <p className="text-sm">{lead.source}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar size={16} className="text-[var(--muted)] shrink-0" />
                <div>
                  <p className="text-xs text-[var(--muted)]">Created</p>
                  <p className="text-sm">{formatDate(lead.createdAt)}</p>
                </div>
              </div>
              {lead.responseTimeSeconds !== null && (
                <div className="flex items-center gap-3">
                  <Clock size={16} className="text-[var(--muted)] shrink-0" />
                  <div>
                    <p className="text-xs text-[var(--muted)]">Response Time</p>
                    <p className="text-sm">
                      {lead.responseTimeSeconds < 60
                        ? `${lead.responseTimeSeconds}s`
                        : `${Math.floor(lead.responseTimeSeconds / 60)}m ${lead.responseTimeSeconds % 60}s`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Form data */}
          {hasFormData && (
            <Card>
              <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Form Data</h2>
              <pre className="bg-[#0a0d1a] border border-white/[0.08] rounded-lg p-4 overflow-x-auto text-xs text-emerald-400 font-mono leading-relaxed">
                {JSON.stringify(formData, null, 2)}
              </pre>
            </Card>
          )}

          {/* Enrichment data */}
          {hasEnrichment && (
            <Card>
              <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Enrichment Data</h2>
              <pre className="bg-[#0a0d1a] border border-white/[0.08] rounded-lg p-4 overflow-x-auto text-xs text-blue-400 font-mono leading-relaxed">
                {JSON.stringify(enrichmentData, null, 2)}
              </pre>
            </Card>
          )}

          {/* Existing response */}
          {lead.responseContent && (
            <Card>
              <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Response Sent</h2>
              <div className="bg-white/[0.04] rounded-lg p-4 text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">
                {lead.responseContent}
              </div>
            </Card>
          )}
        </div>

        {/* Right column - Actions */}
        <div className="space-y-6">
          {/* Qualification card */}
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Qualification</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--muted)]">Current Tier</span>
                <Badge variant={getTierBadgeVariant(lead.qualificationTier)}>
                  {lead.qualificationTier}
                </Badge>
              </div>
              {lead.icpScore !== null && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--muted)]">ICP Score</span>
                  <span className="text-sm font-semibold">{lead.icpScore}</span>
                </div>
              )}
              <div className="pt-2 border-t border-white/[0.06]">
                <Select
                  label="Update Tier"
                  value={selectedTier || lead.qualificationTier}
                  onChange={setSelectedTier}
                  options={TIER_OPTIONS}
                />
                <Button
                  size="sm"
                  className="w-full mt-3"
                  disabled={!selectedTier || selectedTier === lead.qualificationTier}
                  loading={updateQualification.isPending}
                  onClick={() => {
                    if (selectedTier) {
                      updateQualification.mutate({
                        id: lead.id,
                        qualificationTier: selectedTier,
                      });
                    }
                  }}
                >
                  Update Qualification
                </Button>
              </div>
            </div>
          </Card>

          {/* Response card */}
          <Card>
            <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Send Response</h2>
            <div className="space-y-3">
              <textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Write your response to this lead..."
                rows={5}
                className="w-full px-4 py-3 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm resize-none transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] placeholder:text-[var(--muted)]"
              />
              <Button
                size="sm"
                className="w-full"
                disabled={!responseText.trim()}
                loading={respondMutation.isPending}
                onClick={() => {
                  respondMutation.mutate({
                    id: lead.id,
                    responseContent: responseText.trim(),
                  });
                }}
              >
                <Send size={14} className="mr-2" />
                Send Response
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Visitor Session Timeline */}
      {visitorSessions.length > 0 && (
        <Card>
          <h2 className="text-sm font-semibold mb-4 text-[var(--foreground)]">Visitor Sessions</h2>
          <div className="space-y-4">
            {visitorSessions.map((session) => {
              const pages = session.pages as Array<{ url: string; title?: string; timestamp?: string }> | null;
              const utm = session.utm as Record<string, string> | null;

              return (
                <div
                  key={session.id}
                  className="border border-white/[0.06] rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Eye size={14} className="text-[var(--primary)]" />
                      <span className="text-xs font-medium text-[var(--foreground)]">
                        Session: {session.visitorId.slice(0, 12)}...
                      </span>
                    </div>
                    <span className="text-xs text-[var(--muted)]">
                      {formatDate(session.firstSeen)} - {formatDate(session.lastSeen)}
                    </span>
                  </div>

                  {session.referrer && (
                    <p className="text-xs text-[var(--muted)] mb-2">
                      Referrer: <span className="text-[var(--foreground)]">{session.referrer}</span>
                    </p>
                  )}

                  {utm && Object.keys(utm).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {Object.entries(utm).map(([key, value]) => (
                        <Badge key={key} variant="info">
                          {key}: {value}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Page views timeline */}
                  {pages && pages.length > 0 && (
                    <div className="relative pl-4 border-l border-white/[0.08] space-y-2 mt-3">
                      {pages.map((page, idx) => (
                        <div key={idx} className="relative">
                          <div className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-[var(--primary)]" />
                          <p className="text-xs text-[var(--foreground)]">{page.title || page.url}</p>
                          {page.timestamp && (
                            <p className="text-[10px] text-[var(--muted)]">{formatDate(page.timestamp)}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
