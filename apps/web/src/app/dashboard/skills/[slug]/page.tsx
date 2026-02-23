'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import {
  Card,
  Button,
  Badge,
  Skeleton,
  EmptyState,
  useToast,
} from '@/components/ui';
import {
  ArrowLeft,
  Star,
  Download,
  Calendar,
  CheckCircle2,
  Code2,
  MessageSquare,
} from 'lucide-react';

const CATEGORY_COLORS: Record<string, string> = {
  outbound: 'bg-teal-500/20 text-teal-400',
  inbound: 'bg-blue-500/20 text-blue-400',
  content: 'bg-purple-500/20 text-purple-400',
  intelligence: 'bg-amber-500/20 text-amber-400',
  operations: 'bg-slate-500/20 text-slate-400',
};

const CREATOR_BADGE: Record<string, { variant: 'success' | 'info' | 'default'; label: string }> = {
  official: { variant: 'success', label: 'Official' },
  community: { variant: 'info', label: 'Community' },
  custom: { variant: 'default', label: 'Custom' },
};

export default function SkillDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const { toast } = useToast();
  const utils = trpc.useUtils();

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [hoverStar, setHoverStar] = useState(0);

  // ── Queries ──
  const skillQuery = trpc.skillStore.getSkill.useQuery({ slug });
  const skill = skillQuery.data;

  const reviewsQuery = trpc.skillStore.getReviews.useQuery(
    { skillId: skill?.id ?? '', limit: 20, offset: 0 },
    { enabled: !!skill?.id },
  );

  // ── Mutations ──
  const installMutation = trpc.skillStore.install.useMutation({
    onSuccess: () => {
      toast('success', 'Skill installed successfully');
      utils.skillStore.getSkill.invalidate({ slug });
      utils.skillStore.getMySkills.invalidate();
      utils.skillStore.listSkills.invalidate();
    },
    onError: (err) => {
      toast('error', err.message || 'Failed to install');
    },
  });

  const uninstallMutation = trpc.skillStore.uninstall.useMutation({
    onSuccess: () => {
      toast('success', 'Skill uninstalled');
      utils.skillStore.getSkill.invalidate({ slug });
      utils.skillStore.getMySkills.invalidate();
      utils.skillStore.listSkills.invalidate();
    },
    onError: (err) => {
      toast('error', err.message || 'Failed to uninstall');
    },
  });

  const reviewMutation = trpc.skillStore.reviewSkill.useMutation({
    onSuccess: () => {
      toast('success', 'Review submitted');
      setReviewText('');
      setReviewRating(5);
      if (skill?.id) {
        utils.skillStore.getReviews.invalidate({ skillId: skill.id });
        utils.skillStore.getSkill.invalidate({ slug });
      }
    },
    onError: (err) => {
      toast('error', err.message || 'Failed to submit review');
    },
  });

  // ── Loading state ──
  if (skillQuery.isLoading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-6 w-32 mb-6" />
        <Card>
          <Skeleton className="h-40 w-full" />
        </Card>
      </div>
    );
  }

  if (!skill) {
    return (
      <EmptyState
        icon={<Code2 size={28} />}
        title="Skill not found"
        description="The skill you are looking for does not exist or has been removed."
        action={
          <Link href="/dashboard/skills">
            <Button variant="secondary">Back to Skill Store</Button>
          </Link>
        }
      />
    );
  }

  const categoryColor = CATEGORY_COLORS[skill.category] ?? CATEGORY_COLORS.operations;
  const creatorBadge = CREATOR_BADGE[skill.creator] ?? CREATOR_BADGE.custom;
  const config = skill.config as Record<string, unknown> | null;
  const hasConfig = config && Object.keys(config).length > 0;
  const tags = (skill.tags ?? []) as string[];
  const reviews = reviewsQuery.data?.reviews ?? [];

  // Determine if installed — we check by trying to install/uninstall.
  // The getSkill endpoint doesn't return isInstalled, so we use a local toggle approach.
  // We'll rely on the install mutation succeeding (upsert) and uninstall working.
  // For the UI, we track this with a simple state toggle seeded by whether
  // the user's My Skills list includes this skill.
  // However since the detail page is standalone, we'll provide both buttons and let
  // the backend handle idempotency.

  function handleSubmitReview() {
    if (!skill?.id || !reviewText.trim()) return;
    reviewMutation.mutate({
      skillId: skill.id,
      rating: reviewRating,
      reviewText: reviewText.trim(),
    });
  }

  return (
    <div>
      {/* Back link */}
      <Link
        href="/dashboard/skills"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200 mb-6"
      >
        <ArrowLeft size={14} />
        Back to Skill Store
      </Link>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-8">
        <div>
          <h2
            className="text-2xl font-bold mb-2"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            {skill.name}
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize ${categoryColor}`}
            >
              {skill.category}
            </span>
            <Badge variant={creatorBadge.variant}>{creatorBadge.label}</Badge>
            <span className="text-xs text-[var(--muted)]">v{skill.version}</span>
          </div>

          {tags.length > 0 && (
            <div className="flex gap-1.5 mt-3 flex-wrap">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md bg-white/5 text-[10px] text-[var(--muted)] border border-[var(--card-border)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Install/Uninstall buttons */}
        <div className="flex gap-2 shrink-0">
          <Button
            onClick={() => installMutation.mutate({ skillId: skill.id })}
            loading={installMutation.isPending}
          >
            <Download size={14} className="mr-1.5" />
            Install
          </Button>
          <Button
            variant="outline"
            onClick={() => uninstallMutation.mutate({ skillId: skill.id })}
            loading={uninstallMutation.isPending}
          >
            Uninstall
          </Button>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex flex-wrap gap-6 mb-8 text-sm">
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <Download size={16} />
          <span>
            <span className="text-[var(--foreground)] font-medium">
              {skill.installCount}
            </span>{' '}
            installs
          </span>
        </div>
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <Star size={16} className="text-amber-400 fill-amber-400" />
          <span>
            <span className="text-[var(--foreground)] font-medium">
              {skill.averageRating
                ? parseFloat(skill.averageRating).toFixed(1)
                : 'N/A'}
            </span>{' '}
            rating
          </span>
        </div>
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <Calendar size={16} />
          <span>
            Created{' '}
            <span className="text-[var(--foreground)] font-medium">
              {new Date(skill.createdAt).toLocaleDateString()}
            </span>
          </span>
        </div>
      </div>

      {/* Description */}
      <Card className="mb-6">
        <h3
          className="text-base font-semibold mb-3"
          style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
        >
          Description
        </h3>
        <p className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-wrap">
          {skill.description}
        </p>
      </Card>

      {/* Config section */}
      {hasConfig && (
        <Card className="mb-6">
          <h3
            className="text-base font-semibold mb-3"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Configuration
          </h3>
          <pre className="text-xs text-[var(--muted)] bg-white/[0.03] border border-[var(--card-border)] rounded-lg p-4 overflow-x-auto">
            {JSON.stringify(config, null, 2)}
          </pre>
        </Card>
      )}

      {/* OpenClaw Tool Name */}
      {skill.openclawToolName && (
        <Card className="mb-6">
          <h3
            className="text-base font-semibold mb-3"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            OpenClaw Tool
          </h3>
          <div className="flex items-center gap-2">
            <Code2 size={14} className="text-[var(--primary)]" />
            <code className="text-sm text-[var(--primary)] bg-[var(--primary)]/10 px-2.5 py-1 rounded-md">
              {skill.openclawToolName}
            </code>
          </div>
        </Card>
      )}

      {/* Reviews Section */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3
            className="text-base font-semibold"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Reviews
          </h3>
          {reviewsQuery.data && (
            <span className="text-xs text-[var(--muted)]">
              {reviewsQuery.data.total} review{reviewsQuery.data.total !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Add review form */}
        <div className="mb-6 p-4 rounded-lg border border-[var(--card-border)] bg-white/[0.02]">
          <p className="text-sm font-medium mb-3">Leave a Review</p>

          {/* Star rating selector */}
          <div className="flex items-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setReviewRating(star)}
                onMouseEnter={() => setHoverStar(star)}
                onMouseLeave={() => setHoverStar(0)}
                className="cursor-pointer transition-transform duration-100 hover:scale-110"
              >
                <Star
                  size={20}
                  className={`transition-colors duration-150 ${
                    star <= (hoverStar || reviewRating)
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-[var(--card-border)]'
                  }`}
                />
              </button>
            ))}
            <span className="text-xs text-[var(--muted)] ml-2">
              {reviewRating}/5
            </span>
          </div>

          <textarea
            placeholder="Write your review..."
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] min-h-[80px] resize-none mb-3"
          />

          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleSubmitReview}
              loading={reviewMutation.isPending}
              disabled={!reviewText.trim()}
            >
              Submit Review
            </Button>
          </div>
        </div>

        {/* Reviews list */}
        {reviewsQuery.isLoading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-16 w-full" />
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare
              size={24}
              className="mx-auto text-[var(--muted)] mb-2"
            />
            <p className="text-sm text-[var(--muted)]">
              No reviews yet. Be the first to review this skill.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="p-3 rounded-lg border border-[var(--card-border)] bg-white/[0.02]"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={12}
                        className={
                          star <= review.rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-[var(--card-border)]'
                        }
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-[var(--muted)]">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-[var(--muted)]">{review.reviewText}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
