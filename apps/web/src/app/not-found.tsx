import Link from 'next/link';
import { SalesParrotLogo } from '@/components/sales-parrot-logo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center hero-mesh">
      <div className="text-center px-6">
        <div className="w-20 h-20 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center mx-auto mb-4">
          <SalesParrotLogo size={40} className="text-[var(--primary)]" />
        </div>
        <h1 className="text-6xl font-extrabold gradient-text mb-4" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
          404
        </h1>
        <p className="text-lg text-[var(--muted)] mb-8">This page flew the coop. It doesn&apos;t exist.</p>
        <Link
          href="/"
          className="px-8 py-3.5 rounded-xl bg-[var(--primary)] text-white font-semibold hover:bg-[var(--primary-hover)] transition-all glow-primary inline-block"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
