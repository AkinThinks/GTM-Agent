'use client';

import Link from 'next/link';
import { Card, Badge } from '@/components/ui';
import { CompatibilityBadge } from './compatibility-badge';

interface ListingCardProps {
  listing: {
    id: string;
    name: string;
    slug: string;
    description: string;
    category: string;
    pricingTier: string;
    compatibilityScore: number;
    logoUrl: string | null;
    tags: unknown;
  };
}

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

export function ListingCard({ listing }: ListingCardProps) {
  const pricing = pricingBadge[listing.pricingTier] ?? pricingBadge.paid;
  const logoColor = logoColors[listing.category] ?? 'bg-white/10 text-[var(--muted)]';
  const categoryLabel = categoryLabels[listing.category] ?? listing.category;

  return (
    <Link href={`/dashboard/marketplace/${listing.slug}`} className="block group">
      <Card hover className="h-full flex flex-col transition-all duration-200 group-hover:border-[var(--primary)]/50">
        <div className="flex items-start gap-3 mb-3">
          {/* Logo placeholder */}
          {listing.logoUrl ? (
            <img
              src={listing.logoUrl}
              alt={listing.name}
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
          ) : (
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold shrink-0 ${logoColor}`}
            >
              {listing.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate">{listing.name}</h3>
            <Badge variant="default" className="mt-0.5">
              {categoryLabel}
            </Badge>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-[var(--muted)] line-clamp-2 mb-4 flex-1">
          {listing.description}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between mt-auto pt-3 border-t border-[var(--card-border)]">
          <CompatibilityBadge score={listing.compatibilityScore} size="sm" />
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${pricing.className}`}
          >
            {pricing.label}
          </span>
        </div>
      </Card>
    </Link>
  );
}
