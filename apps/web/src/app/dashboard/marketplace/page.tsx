'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Input, Select, EmptyState, SkeletonCard } from '@/components/ui';
import { ListingCard } from '@/components/marketplace/listing-card';
import { Store, Search } from 'lucide-react';

const CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'crm', label: 'CRM' },
  { value: 'enrichment', label: 'Enrichment' },
  { value: 'email', label: 'Email' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'content', label: 'Content' },
  { value: 'scheduling', label: 'Scheduling' },
  { value: 'communication', label: 'Communication' },
];

const PRICING_TIERS = [
  { value: '', label: 'All Pricing' },
  { value: 'free', label: 'Free' },
  { value: 'freemium', label: 'Freemium' },
  { value: 'paid', label: 'Paid' },
  { value: 'enterprise', label: 'Enterprise' },
];

export default function MarketplacePage() {
  const [category, setCategory] = useState('');
  const [pricingTier, setPricingTier] = useState('');
  const [search, setSearch] = useState('');

  const listings = trpc.marketplace.listListings.useQuery({
    category: category || undefined,
    pricingTier: pricingTier || undefined,
    search: search || undefined,
    limit: 24,
    offset: 0,
  });

  const items = listings.data?.listings ?? [];
  const total = listings.data?.total ?? 0;

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h2
          className="text-2xl font-bold"
          style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
        >
          Software Marketplace
        </h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          Browse 300+ GTM tools with agent compatibility scores
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-4 mb-8">
        {/* Category pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategory(cat.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200 cursor-pointer ${
                category === cat.value
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--primary)]/50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search and pricing filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none"
            />
            <Input
              placeholder="Search tools..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="w-48">
            <Select
              value={pricingTier}
              onChange={setPricingTier}
              options={PRICING_TIERS}
            />
          </div>
        </div>
      </div>

      {/* Results */}
      {listings.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Store size={28} />}
          title="No tools found"
          description="Try adjusting your filters or search query to find more tools."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
          <p className="text-xs text-[var(--muted)] text-center pt-6">
            Showing {items.length} of {total} tools
          </p>
        </>
      )}
    </div>
  );
}
