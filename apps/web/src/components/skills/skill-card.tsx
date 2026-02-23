'use client';

import Link from 'next/link';
import { Card, Badge } from '@/components/ui';
import { Star, Download } from 'lucide-react';

// Category color mapping
const CATEGORY_COLORS: Record<string, string> = {
  outbound: 'bg-teal-500/20 text-teal-400',
  inbound: 'bg-blue-500/20 text-blue-400',
  content: 'bg-purple-500/20 text-purple-400',
  intelligence: 'bg-amber-500/20 text-amber-400',
  operations: 'bg-slate-500/20 text-slate-400',
};

const CATEGORY_ICON_BG: Record<string, string> = {
  outbound: 'bg-teal-500/15',
  inbound: 'bg-blue-500/15',
  content: 'bg-purple-500/15',
  intelligence: 'bg-amber-500/15',
  operations: 'bg-slate-500/15',
};

const CATEGORY_ICON_TEXT: Record<string, string> = {
  outbound: 'text-teal-400',
  inbound: 'text-blue-400',
  content: 'text-purple-400',
  intelligence: 'text-amber-400',
  operations: 'text-slate-400',
};

// Creator badge variant mapping
const CREATOR_BADGE: Record<string, { variant: 'success' | 'info' | 'default'; label: string }> = {
  official: { variant: 'success', label: 'Official' },
  community: { variant: 'info', label: 'Community' },
  custom: { variant: 'default', label: 'Custom' },
};

export interface SkillCardData {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  creator: string;
  version: number;
  installCount: number;
  averageRating: string | null;
}

export function SkillCard({ skill }: { skill: SkillCardData }) {
  const categoryColor = CATEGORY_COLORS[skill.category] ?? CATEGORY_COLORS.operations;
  const iconBg = CATEGORY_ICON_BG[skill.category] ?? CATEGORY_ICON_BG.operations;
  const iconText = CATEGORY_ICON_TEXT[skill.category] ?? CATEGORY_ICON_TEXT.operations;
  const creatorBadge = CREATOR_BADGE[skill.creator] ?? CREATOR_BADGE.custom;

  return (
    <Link href={`/dashboard/skills/${skill.slug}`} className="block">
      <Card hover className="h-full flex flex-col">
        <div className="flex items-start gap-3 mb-3">
          {/* Category icon circle */}
          <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
            <span className={`text-base font-bold ${iconText}`}>
              {skill.name.charAt(0).toUpperCase()}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
              {skill.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium capitalize ${categoryColor}`}>
                {skill.category}
              </span>
              <Badge variant={creatorBadge.variant} className="text-[10px] !px-2 !py-0.5">
                {creatorBadge.label}
              </Badge>
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-[var(--muted)] line-clamp-2 flex-1 mb-3">
          {skill.description}
        </p>

        {/* Bottom stats row */}
        <div className="flex items-center gap-4 text-[11px] text-[var(--muted)] pt-3 border-t border-[var(--card-border)]">
          <span className="flex items-center gap-1">
            <Download size={12} />
            {skill.installCount}
          </span>
          {skill.averageRating && (
            <span className="flex items-center gap-1">
              <Star size={12} className="text-amber-400 fill-amber-400" />
              {parseFloat(skill.averageRating).toFixed(1)}
            </span>
          )}
          <span className="ml-auto">v{skill.version}</span>
        </div>
      </Card>
    </Link>
  );
}
