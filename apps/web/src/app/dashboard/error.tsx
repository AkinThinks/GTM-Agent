'use client';

import { Button, Card } from '@/components/ui';
import { SalesParrotLogo } from '@/components/sales-parrot-logo';

export default function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md text-center">
        <div className="w-14 h-14 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center mx-auto mb-4">
          <SalesParrotLogo size={28} className="text-[var(--primary)]" />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Something went wrong</h2>
        <p className="text-sm text-[var(--muted)] mb-6">
          {error.message || 'An unexpected error occurred. Please try again.'}
        </p>
        <Button onClick={reset}>Try Again</Button>
      </Card>
    </div>
  );
}
