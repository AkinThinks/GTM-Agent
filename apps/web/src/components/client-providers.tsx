'use client';

import { ToastProvider } from '@/components/ui';

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
