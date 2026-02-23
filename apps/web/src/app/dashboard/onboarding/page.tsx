'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { OnboardingChat } from '@/components/onboarding/onboarding-chat';
import { Spinner } from '@/components/ui';

export default function OnboardingPage() {
  const router = useRouter();
  const [showCompletion, setShowCompletion] = useState(false);

  // Get or create session
  const sessionQuery = trpc.onboarding.getConversationSessionId.useQuery(undefined, {
    retry: 3,
  });

  // Poll onboarding state to detect completion
  const stateQuery = trpc.onboarding.getState.useQuery(undefined, {
    refetchInterval: 5000,
    enabled: !!sessionQuery.data?.sessionId,
  });

  // Detect completion from polling
  useEffect(() => {
    if (stateQuery.data?.completedAt && !showCompletion) {
      setShowCompletion(true);
      const timer = setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [stateQuery.data?.completedAt, showCompletion, router]);

  // If session query says already complete, redirect
  useEffect(() => {
    if (sessionQuery.data?.isComplete) {
      router.push('/dashboard');
    }
  }, [sessionQuery.data?.isComplete, router]);

  // Loading state
  if (sessionQuery.isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="w-6 h-6 text-[var(--primary)]" />
          <p className="text-sm text-[var(--muted)]">Setting up your onboarding session...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (sessionQuery.isError) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-[var(--error)]">Failed to start onboarding session.</p>
          <button
            onClick={() => sessionQuery.refetch()}
            className="text-sm text-[var(--primary)] hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // Completion animation
  if (showCompletion) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-500">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <CheckCircle2 size={32} className="text-emerald-400" />
          </div>
          <h2 className="text-xl font-semibold text-[var(--foreground)]">You&apos;re all set!</h2>
          <p className="text-sm text-[var(--muted)]">Redirecting to your dashboard...</p>
        </div>
      </div>
    );
  }

  const sessionId = sessionQuery.data?.sessionId;
  if (!sessionId) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="shrink-0 mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Welcome to SalesParrot</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Let&apos;s get your AI employee set up. Just answer a few questions and it&apos;ll start working in minutes.
        </p>
      </div>

      {/* Chat */}
      <div className="flex-1 min-h-0">
        <OnboardingChat sessionId={sessionId} />
      </div>

      {/* Skip link */}
      <div className="shrink-0 pt-4">
        <Link
          href="/dashboard/settings/workflow-profile"
          className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          Skip Onboarding
        </Link>
      </div>
    </div>
  );
}
