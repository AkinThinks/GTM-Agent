import Link from 'next/link';
import { SalesParrotLogo } from '@/components/sales-parrot-logo';

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal header */}
      <header className="h-14 border-b border-[var(--card-border)] flex items-center px-6 gap-3">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#14B8A6] to-[#0D9488] flex items-center justify-center">
            <SalesParrotLogo size={14} className="text-white" />
          </div>
          <span className="font-bold text-sm" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>Sales Parrot</span>
        </Link>
        <span className="text-[var(--muted)] text-xs ml-auto">Setup takes ~5 minutes</span>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-start justify-center p-6 pt-8">
        <div className="w-full max-w-2xl">{children}</div>
      </main>
    </div>
  );
}
