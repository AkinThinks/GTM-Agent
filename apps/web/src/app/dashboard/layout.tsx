'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Mail, FileText,
  MessageSquare, BarChart3, Bell, Settings,
  Clock,
  type LucideIcon,
} from 'lucide-react';
import { CommandBar } from '@/components/command-bar';

interface NavItem { href: string; label: string; icon: LucideIcon }

const mainNav: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/approvals', label: 'Approvals', icon: Bell },
  { href: '/dashboard/activity', label: 'Activity', icon: Clock },
  { href: '/dashboard/contacts', label: 'Contacts', icon: Users },
  { href: '/dashboard/campaigns', label: 'Campaigns', icon: Mail },
  { href: '/dashboard/content', label: 'Content', icon: FileText },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
];

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const isActive = item.href === '/dashboard'
    ? pathname === '/dashboard'
    : pathname.startsWith(item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={`group flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-colors duration-150 ${
        isActive
          ? 'bg-[var(--primary)]/10 text-[var(--foreground)]'
          : 'text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-white/[0.04]'
      }`}
    >
      <Icon
        size={16}
        className={`shrink-0 transition-colors duration-150 ${
          isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)] group-hover:text-[var(--foreground)]'
        }`}
      />
      <span className={isActive ? 'font-semibold' : 'font-medium'}>{item.label}</span>
    </Link>
  );
}

function UserSection() {
  if (!process.env['NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY']) {
    return <span className="text-xs text-[var(--muted)]">Dev Mode</span>;
  }
  return <span className="text-xs text-[var(--muted)]">Account</span>;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-56 shrink-0 border-r border-[var(--card-border)] flex-col">
        {/* Logo */}
        <div className="px-5 py-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Image src="/images/logo.png" alt="SalesParrot" width={28} height={28} className="rounded-md" />
            <span className="text-[14px] font-bold tracking-tight" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
              SalesParrot
            </span>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5">
          {mainNav.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}

          {/* Web chat fallback */}
          <div className="px-3 mt-4 pt-4 border-t border-[var(--card-border)]">
            <NavLink item={{ href: '/dashboard/chat', label: 'Web Chat', icon: MessageSquare }} pathname={pathname} />
            <p className="px-3 mt-1 text-[10px] text-[var(--muted)]/60">Primary: WhatsApp / Telegram</p>
          </div>
        </nav>

        {/* Bottom */}
        <div className="px-3 pb-3">
          <div className="mb-2 mx-2 border-t border-[var(--card-border)]" />
          <NavLink item={{ href: '/dashboard/settings', label: 'Settings', icon: Settings }} pathname={pathname} />
          <div className="mt-3 px-3">
            <UserSection />
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 h-13 border-b border-[var(--card-border)] bg-[var(--background)]/90 backdrop-blur-xl flex items-center px-4 gap-2.5">
        <Image src="/images/logo.png" alt="SalesParrot" width={24} height={24} className="rounded-md" />
        <span className="font-bold text-sm" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>SalesParrot</span>
      </div>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pt-14 md:pt-0 pb-20">
        <div className="p-5 md:p-8 max-w-6xl">{children}</div>
      </main>

      <CommandBar />
    </div>
  );
}
