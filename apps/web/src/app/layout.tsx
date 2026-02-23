import type { Metadata } from 'next';
import { TRPCProvider } from '@/lib/trpc/provider';
import { ClientProviders } from '@/components/client-providers';
import '@fontsource/stack-sans-notch/400.css';
import '@fontsource/stack-sans-notch/500.css';
import '@fontsource/stack-sans-notch/600.css';
import '@fontsource/stack-sans-notch/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'SalesParrot — AI Employee for Sales & Marketing',
  description: 'An AI employee that logs into your tools — HubSpot, Apollo, Canva, LinkedIn, Mailchimp — and does the work. Finding leads, creating content, running campaigns. Like hiring a worker, not buying software.',
  keywords: ['AI sales agent', 'AI marketing agent', 'sales automation', 'AI employee', 'outbound sales', 'content creation'],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const hasClerkKey = !!process.env['NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY'];

  const content = (
    <TRPCProvider>
      <ClientProviders>{children}</ClientProviders>
    </TRPCProvider>
  );

  if (hasClerkKey) {
    const { ClerkProvider } = await import('@clerk/nextjs');
    return (
      <html lang="en">
        <body style={{ fontFamily: "'Stack Sans Notch', system-ui, -apple-system, sans-serif" }}>
          <ClerkProvider>{content}</ClerkProvider>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body style={{ fontFamily: "'Stack Sans Notch', system-ui, -apple-system, sans-serif" }}>
        {content}
      </body>
    </html>
  );
}
