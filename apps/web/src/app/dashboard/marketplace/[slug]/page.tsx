'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Card, Button, Badge, Input, Select, Skeleton, EmptyState, useToast } from '@/components/ui';
import { CompatibilityBadge } from '@/components/marketplace/compatibility-badge';
import {
  ArrowLeft,
  ExternalLink,
  Zap,
  Star,
  MessageSquare,
  Globe,
  Tag,
  ShieldCheck,
  Layers,
} from 'lucide-react';

const categoryLabels: Record<string, string> = {
  crm: 'CRM',
  enrichment: 'Enrichment',
  email: 'Email',
  linkedin: 'LinkedIn',
  analytics: 'Analytics',
  content: 'Content',
  scheduling: 'Scheduling',
  communication: 'Communication',
};

const pricingBadge: Record<string, { label: string; className: string }> = {
  free: { label: 'Free', className: 'bg-emerald-500/10 text-emerald-400' },
  freemium: { label: 'Freemium', className: 'bg-blue-500/10 text-blue-400' },
  paid: { label: 'Paid', className: 'bg-white/10 text-[var(--muted)]' },
  enterprise: { label: 'Enterprise', className: 'bg-indigo-500/10 text-indigo-400' },
};

const logoColors: Record<string, string> = {
  crm: 'bg-blue-500/20 text-blue-400',
  enrichment: 'bg-purple-500/20 text-purple-400',
  email: 'bg-emerald-500/20 text-emerald-400',
  linkedin: 'bg-sky-500/20 text-sky-400',
  analytics: 'bg-amber-500/20 text-amber-400',
  content: 'bg-pink-500/20 text-pink-400',
  scheduling: 'bg-teal-500/20 text-teal-400',
  communication: 'bg-indigo-500/20 text-indigo-400',
};

export default function MarketplaceDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { toast } = useToast();

  const listing = trpc.marketplace.getListing.useQuery({ slug });
  const data = listing.data;

  const reviews = trpc.marketplace.getReviews.useQuery(
    { listingId: data?.id ?? '' },
    { enabled: !!data?.id },
  );

  const utils = trpc.useUtils();

  const setupMutation = trpc.marketplace.startSetupSession.useMutation({
    onSuccess: () => {
      toast('success', 'Setup session started. The agent will guide you through configuration.');
    },
    onError: () => {
      toast('error', 'Failed to start setup session. Please try again.');
    },
  });

  const createReviewMutation = trpc.marketplace.createReview.useMutation({
    onSuccess: () => {
      utils.marketplace.getReviews.invalidate({ listingId: data?.id ?? '' });
      setReviewText('');
      setReviewRating('5');
      setReviewType('compatibility');
      toast('success', 'Review submitted successfully.');
    },
    onError: () => {
      toast('error', 'Failed to submit review. Please try again.');
    },
  });

  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewType, setReviewType] = useState('compatibility');

  if (listing.isLoading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-40 w-full mb-6" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <Link
          href="/dashboard/marketplace"
          className="inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline mb-4"
        >
          <ArrowLeft size={14} /> Back to Marketplace
        </Link>
        <EmptyState
          icon={<Layers size={28} />}
          title="Listing not found"
          description="This tool listing could not be found. It may have been removed."
          action={
            <Link href="/dashboard/marketplace">
              <Button>Browse Marketplace</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const pricing = pricingBadge[data.pricingTier] ?? pricingBadge.paid;
  const logoColor = logoColors[data.category] ?? 'bg-white/10 text-[var(--muted)]';
  const categoryLabel = categoryLabels[data.category] ?? data.category;
  const tags = Array.isArray(data.tags) ? (data.tags as string[]) : [];
  const reviewItems = reviews.data?.reviews ?? [];
  const reviewTotal = reviews.data?.total ?? 0;

  return (
    <div>
      {/* Back link */}
      <Link
        href="/dashboard/marketplace"
        className="inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline mb-6"
      >
        <ArrowLeft size={14} /> Back to Marketplace
      </Link>

      {/* Header section */}
      <Card className="mb-6">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          {/* Logo */}
          {data.logoUrl ? (
            <img
              src={data.logoUrl}
              alt={data.name}
              className="w-16 h-16 rounded-xl object-cover shrink-0"
            />
          ) : (
            <div
              className={`w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-bold shrink-0 ${logoColor}`}
            >
              {data.name.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1
                className="text-2xl font-bold"
                style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
              >
                {data.name}
              </h1>
              <Badge variant="default">{categoryLabel}</Badge>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${pricing.className}`}
              >
                {pricing.label}
              </span>
            </div>

            <div className="flex items-center gap-4 mb-3">
              <CompatibilityBadge score={data.compatibilityScore} size="lg" />
              <span className="text-sm text-[var(--muted)]">Agent Compatibility</span>
            </div>

            <p className="text-sm text-[var(--muted)]">{data.description}</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Compatibility Notes */}
          {data.compatibilityNotes && (
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck size={18} className="text-[var(--primary)]" />
                <h3
                  className="text-lg font-semibold"
                  style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
                >
                  Compatibility Details
                </h3>
              </div>
              <p className="text-sm text-[var(--muted)]">{data.compatibilityNotes}</p>
            </Card>
          )}

          {/* Setup section */}
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Zap size={18} className="text-[var(--primary)]" />
              <h3
                className="text-lg font-semibold"
                style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
              >
                Setup with Agent
              </h3>
            </div>
            <p className="text-sm text-[var(--muted)] mb-4">
              Let the agent guide you through setting up {data.name} for your workflow.
              The agent will help configure the integration and verify connectivity.
            </p>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setupMutation.mutate({ listingId: data.id })}
                loading={setupMutation.isPending}
              >
                <Zap size={14} className="mr-1.5" />
                Start Setup
              </Button>
              {data.linkedSkillId && (
                <Badge variant="info">
                  <Layers size={12} className="mr-1" />
                  Linked Skill Available
                </Badge>
              )}
            </div>
          </Card>

          {/* Reviews section */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MessageSquare size={18} className="text-[var(--primary)]" />
                <h3
                  className="text-lg font-semibold"
                  style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
                >
                  Reviews
                </h3>
                {reviewTotal > 0 && (
                  <Badge variant="default">{reviewTotal}</Badge>
                )}
              </div>
            </div>

            {/* Review list */}
            {reviews.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : reviewItems.length === 0 ? (
              <p className="text-sm text-[var(--muted)] py-4">
                No reviews yet. Be the first to share your experience.
              </p>
            ) : (
              <div className="space-y-4 mb-6">
                {reviewItems.map((review) => (
                  <div
                    key={review.id}
                    className="p-3 rounded-lg bg-[var(--background)] border border-[var(--card-border)]"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={
                              i < review.rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-white/10'
                            }
                          />
                        ))}
                      </div>
                      <Badge variant="default">{review.reviewType}</Badge>
                      <span className="text-[10px] text-[var(--muted)]">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--muted)]">{review.reviewText}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Add review form */}
            <div className="border-t border-[var(--card-border)] pt-4 mt-4">
              <h4 className="text-sm font-semibold mb-3">Add Your Review</h4>
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="w-28">
                    <Select
                      label="Rating"
                      value={reviewRating}
                      onChange={setReviewRating}
                      options={[
                        { value: '5', label: '5 Stars' },
                        { value: '4', label: '4 Stars' },
                        { value: '3', label: '3 Stars' },
                        { value: '2', label: '2 Stars' },
                        { value: '1', label: '1 Star' },
                      ]}
                    />
                  </div>
                  <div className="w-44">
                    <Select
                      label="Review Type"
                      value={reviewType}
                      onChange={setReviewType}
                      options={[
                        { value: 'compatibility', label: 'Compatibility' },
                        { value: 'usability', label: 'Usability' },
                        { value: 'value', label: 'Value' },
                        { value: 'support', label: 'Support' },
                      ]}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-[var(--muted)] block mb-1.5">
                    Your Review
                  </label>
                  <textarea
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share your experience using this tool with the agent..."
                    className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm focus:outline-none focus:border-[var(--primary)] min-h-[80px] resize-none"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={() =>
                      createReviewMutation.mutate({
                        listingId: data.id,
                        rating: parseInt(reviewRating, 10),
                        reviewText,
                        reviewType,
                      })
                    }
                    loading={createReviewMutation.isPending}
                    disabled={!reviewText.trim()}
                  >
                    Submit Review
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick info */}
          <Card>
            <h4
              className="text-sm font-semibold mb-4"
              style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
            >
              Quick Info
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Globe size={14} className="text-[var(--muted)] shrink-0" />
                <a
                  href={data.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--primary)] hover:underline truncate"
                >
                  {data.websiteUrl.replace(/^https?:\/\//, '')}
                </a>
              </div>

              {data.affiliateUrl && (
                <div className="flex items-center gap-2 text-sm">
                  <ExternalLink size={14} className="text-[var(--muted)] shrink-0" />
                  <a
                    href={data.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--primary)] hover:underline"
                  >
                    Special Partner Link
                  </a>
                </div>
              )}

              {data.pricingDetails && (
                <div className="text-sm">
                  <span className="text-[var(--muted)]">Pricing: </span>
                  <span>{data.pricingDetails}</span>
                </div>
              )}
            </div>
          </Card>

          {/* Tags */}
          {tags.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Tag size={14} className="text-[var(--muted)]" />
                <h4 className="text-sm font-semibold">Tags</h4>
              </div>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full text-xs bg-white/5 text-[var(--muted)] border border-[var(--card-border)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Card>
          )}

          {/* Visit website CTA */}
          <a
            href={data.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Button variant="outline" className="w-full">
              <ExternalLink size={14} className="mr-1.5" />
              Visit Website
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
