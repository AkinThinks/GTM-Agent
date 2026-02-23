import Link from 'next/link';

const hasClerkKey = !!process.env['NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY'];

// Only import Clerk component when the key exists to avoid provider errors
const LazySignIn = hasClerkKey
  ? require('@clerk/nextjs').SignIn
  : null;

export default function SignInPage() {
  if (LazySignIn) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LazySignIn />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0D1A]">
      <div className="max-w-md w-full mx-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0C0F1D] p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#14B8A6]/10 flex items-center justify-center mx-auto mb-5">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h1
            className="text-2xl font-bold text-[#F1F5F9] mb-2"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Sign in
          </h1>
          <p className="text-sm text-[#94A3B8] mb-6">
            Authentication is not configured yet. Set up Clerk to enable sign-in.
          </p>
          <div className="space-y-3 text-left mb-6">
            <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-3">
              <p className="text-xs text-[#64748B] font-mono">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</p>
            </div>
            <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-3">
              <p className="text-xs text-[#64748B] font-mono">CLERK_SECRET_KEY</p>
            </div>
          </div>
          <p className="text-xs text-[#64748B] mb-6">
            Add these to <code className="text-[#14B8A6]">.env.local</code> and restart the dev server.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14B8A6] text-white font-semibold text-sm hover:bg-[#0D9488] transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
