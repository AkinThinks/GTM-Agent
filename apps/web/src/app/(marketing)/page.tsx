'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Zap,
  Brain,
  Send,
  Target,
  FileText,
  CheckCircle2,
  Loader2,
  Github,
  Twitter,
  Linkedin,
  Menu,
  X,
  Globe,
  MousePointer,
  Bell,
  Users,
} from 'lucide-react';

/* ─── Animation ─── */
const ease = [0.22, 1, 0.36, 1] as const;
const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
};
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};
const jakarta = { fontFamily: "'Stack Sans Notch', sans-serif" };

/* ─── Data ─── */

// Tools the agent can use — organized by category
const toolCategories = [
  {
    label: 'CRM & Sales',
    color: '#FF7A59',
    tools: ['HubSpot', 'Salesforce', 'Pipedrive', 'Close', 'Folk', 'Copper'],
  },
  {
    label: 'Lead Intelligence',
    color: '#6C63FF',
    tools: ['Apollo', 'Clay', 'ZoomInfo', 'Lusha', 'Clearbit', 'Hunter.io'],
  },
  {
    label: 'Design & Creative',
    color: '#00C4CC',
    tools: ['Canva', 'Gamma', 'Napkin', 'Beautiful.ai', 'Pitch'],
  },
  {
    label: 'Video',
    color: '#00F0B5',
    tools: ['HeyGen', 'Pictory', 'Loom', 'InVideo AI', 'Fliki'],
  },
  {
    label: 'Social Media',
    color: '#0A66C2',
    tools: ['LinkedIn', 'Buffer', 'Hootsuite', 'Later', 'Typefully', 'X/Twitter'],
  },
  {
    label: 'Email Marketing',
    color: '#FFE01B',
    tools: ['Mailchimp', 'ConvertKit', 'Brevo', 'ActiveCampaign', 'Loops'],
  },
  {
    label: 'Content & Docs',
    color: '#E16259',
    tools: ['Notion', 'WordPress', 'Webflow', 'Ghost', 'Google Docs', 'Medium'],
  },
  {
    label: 'Ads',
    color: '#4285F4',
    tools: ['AdCreative.ai', 'Google Ads', 'Meta Ads', 'LinkedIn Ads'],
  },
  {
    label: 'Analytics',
    color: '#F9AB00',
    tools: ['Google Analytics', 'PostHog', 'Mixpanel', 'Hotjar'],
  },
  {
    label: 'Scheduling & Ops',
    color: '#006BFF',
    tools: ['Calendly', 'Cal.com', 'Zapier', 'Make', 'Slack', 'Airtable'],
  },
];

// Flatten for marquee
const allTools = toolCategories.flatMap((c) => c.tools);

// Impressive multi-tool scenarios
const scenarios = [
  {
    icon: Send,
    title: 'Full Product Launch',
    desc: 'One command. Nine tools. Your entire launch campaign.',
    steps: [
      { tool: 'Notion', action: 'Writes launch blog post' },
      { tool: 'Canva', action: 'Designs announcement graphic (template)' },
      { tool: 'HeyGen', action: 'Creates AI video announcement' },
      { tool: 'Mailchimp', action: 'Builds launch email campaign' },
      { tool: 'LinkedIn', action: 'Posts announcement + graphic' },
      { tool: 'Buffer', action: 'Schedules across all socials' },
      { tool: 'Apollo', action: 'Finds 100 matching prospects' },
      { tool: 'Gmail', action: 'Sends personalized outreach' },
      { tool: 'HubSpot', action: 'Creates deals in pipeline' },
    ],
  },
  {
    icon: Target,
    title: 'Competitor Takedown',
    desc: '"Competitor X just raised $10M. Go after their customers."',
    steps: [
      { tool: 'Web', action: 'Researches competitor features & pricing' },
      { tool: 'G2 / Capterra', action: 'Reads their reviews & weaknesses' },
      { tool: 'LinkedIn', action: 'Finds their customers & users' },
      { tool: 'Apollo', action: 'Enriches contacts with emails' },
      { tool: 'Gamma', action: 'Creates comparison slide deck' },
      { tool: 'Napkin', action: 'Generates comparison infographic' },
      { tool: 'Gmail', action: 'Sends targeted switch campaigns' },
      { tool: 'HubSpot', action: 'Tracks in "Migration" pipeline' },
    ],
  },
  {
    icon: FileText,
    title: 'Weekly Content Machine',
    desc: 'Runs every week. Automatically. You just approve.',
    steps: [
      { tool: 'Web / Reddit', action: 'Researches trending topics' },
      { tool: 'Notion', action: 'Writes 3 blog posts' },
      { tool: 'Canva', action: 'Designs social graphics for each' },
      { tool: 'Pictory', action: 'Turns blog posts into short videos' },
      { tool: 'WordPress', action: 'Publishes blog posts' },
      { tool: 'Buffer', action: 'Schedules week of social content' },
      { tool: 'Mailchimp', action: 'Builds weekly newsletter' },
      { tool: 'Analytics', action: 'Reports on last week performance' },
    ],
  },
];

const agentResults = [
  { tool: 'Apollo', result: 'Found 47 leads matching your ICP', metric: 'ICP score 92%', done: true, delay: 0.8 },
  { tool: 'HubSpot', result: 'Created 47 deals in pipeline', metric: '$127K total value', done: true, delay: 1.2 },
  { tool: 'Gmail', result: 'Sent 15 personalized emails', metric: '4 opened · 1 reply', done: true, delay: 1.6 },
  { tool: 'Canva', result: 'Designed launch graphic', metric: 'From brand template', done: true, delay: 2.0 },
  { tool: 'LinkedIn', result: 'Posted announcement', metric: '12 impressions', done: true, delay: 2.4 },
  { tool: 'Buffer', result: 'Scheduling 6 posts across socials', metric: 'In progress...', done: false, delay: 2.8 },
];

const steps = [
  { n: '01', title: 'Sign up', desc: 'Connect your WhatsApp or Telegram. Enter your company URL. Done.' },
  { n: '02', title: 'Agent researches you', desc: 'It reads your site, figures out what you sell, and identifies your ideal customers. Automatically.' },
  { n: '03', title: 'First results in 5 min', desc: 'Your phone buzzes: "Found 10 leads, drafted outreach, and created a LinkedIn post. Review here."' },
];

const foundingFeatures = [
  'Find leads and run outreach',
  'Write and post content',
  'Create videos and graphics',
  'Run ad campaigns',
  'Manage your CRM and pipeline',
  'Monitor competitors and market',
  'WhatsApp and Telegram access',
  'Daily briefings with results',
  'All 50+ tools included',
];

/* ─── Page ─── */
export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <div className="bg-white text-[#1E293B] min-h-screen">

      {/* ═══ NAV ═══ */}
      <nav
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 backdrop-blur-xl border-b border-black/[0.06] shadow-[0_1px_40px_-10px_rgba(0,0,0,0.08)]'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-[1120px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Image src="/images/logo.png" alt="SalesParrot" width={30} height={30} className="rounded-lg" priority />
            <span className="text-[15px] font-bold tracking-tight" style={jakarta}>SalesParrot</span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <Link href="#tools" className="text-[13px] text-[#64748B] hover:text-[#1E293B] transition-colors">Tools</Link>
            <Link href="#scenarios" className="text-[13px] text-[#64748B] hover:text-[#1E293B] transition-colors">Use cases</Link>
            <Link href="#pricing" className="text-[13px] text-[#64748B] hover:text-[#1E293B] transition-colors">Pricing</Link>
          </div>
          <div className="hidden md:flex items-center gap-5">
            <Link href="/sign-in" className="text-[13px] text-[#64748B] hover:text-[#1E293B] transition-colors">Sign in</Link>
            <Link href="/sign-up" className="h-9 px-4 inline-flex items-center rounded-lg bg-[#14B8A6] text-white text-[13px] font-semibold hover:bg-[#0D9488] transition-colors">
              Get started
            </Link>
          </div>
          <button onClick={() => setMobileMenu(!mobileMenu)} className="md:hidden p-2 -mr-2 text-[#64748B] hover:text-[#1E293B] transition-colors">
            {mobileMenu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {mobileMenu && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease }}
            className="md:hidden border-t border-black/[0.06] bg-white/95 backdrop-blur-xl px-6 py-4 space-y-3"
          >
            <Link href="#tools" onClick={() => setMobileMenu(false)} className="block text-sm text-[#64748B] py-2">Tools</Link>
            <Link href="#scenarios" onClick={() => setMobileMenu(false)} className="block text-sm text-[#64748B] py-2">Use cases</Link>
            <Link href="#pricing" onClick={() => setMobileMenu(false)} className="block text-sm text-[#64748B] py-2">Pricing</Link>
            <div className="pt-2 border-t border-black/[0.06] flex items-center gap-3">
              <Link href="/sign-in" className="text-sm text-[#64748B]">Sign in</Link>
              <Link href="/sign-up" className="h-9 px-4 inline-flex items-center rounded-lg bg-[#14B8A6] text-white text-sm font-semibold">Get started</Link>
            </div>
          </motion.div>
        )}
      </nav>

      {/* ═══ HERO ═══ */}
      <section className="relative pt-36 pb-16 md:pt-44 md:pb-20 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(20,184,166,0.06) 0%, transparent 70%)' }} />
        <div className="absolute inset-0 grid-bg-light pointer-events-none opacity-50" />

        <div className="relative max-w-[1120px] mx-auto px-6">
          <motion.div variants={stagger} initial="hidden" animate="visible" className="max-w-[720px] mx-auto text-center">
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#14B8A6]/20 bg-[#F0FDFA] mb-7">
              <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6]" />
              <span className="text-[11px] text-[#14B8A6] font-semibold tracking-wide uppercase">AI employee &middot; 50+ tools</span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-[40px] sm:text-[52px] md:text-[64px] font-extrabold tracking-[-0.03em] leading-[1.08]"
              style={jakarta}
            >
              It uses{' '}
              <span className="gradient-text">your tools.</span>
              <br />
              It does{' '}
              <span className="gradient-text">your work.</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="mt-6 text-[17px] text-[#64748B] leading-relaxed max-w-[540px] mx-auto">
              SalesParrot opens a browser and logs into sales and marketing tools like HubSpot, Canva, HeyGen, LinkedIn, Mailchimp, and more. It handles your outbound, content, video, and ads. Like an employee.
            </motion.p>

            <motion.div variants={fadeUp} className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/sign-up"
                className="h-12 px-7 inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] text-white font-semibold text-[15px] hover:bg-[#0D9488] transition-all shadow-[0_0_32px_-6px_rgba(20,184,166,0.45)]"
              >
                Get your agent <ArrowRight size={16} />
              </Link>
              <span className="text-[13px] text-[#64748B]">$99/mo founding rate &middot; Results in 5 minutes</span>
            </motion.div>

            <motion.div variants={fadeUp} className="mt-6 flex items-center justify-center gap-2">
              <Image src="/images/openclaw-avatar.png" alt="OpenClaw" width={16} height={16} className="rounded-sm opacity-60" />
              <span className="text-[11px] text-[#94A3B8]">Powered by <span className="text-[#64748B] font-medium">OpenClaw</span>, the open-source AI agent runtime</span>
            </motion.div>
          </motion.div>

          {/* Agent preview — showing it navigating real tools (STAYS DARK) */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease, delay: 0.35 }}
            className="mt-14 max-w-[680px] mx-auto"
          >
            <div className="rounded-xl border border-black/[0.08] bg-[#0C0F1D] shadow-[0_20px_80px_-20px_rgba(0,0,0,0.25)] overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.01]">
                <div className="flex items-center gap-2">
                  <Image src="/images/logo.png" alt="" width={18} height={18} className="rounded" />
                  <span className="text-[11px] font-semibold text-[#CBD5E1]">SalesParrot Agent</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-emerald-400 font-medium">Working</span>
                </div>
              </div>

              {/* Summary bar */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className="px-4 py-2 border-b border-white/[0.04] bg-white/[0.01]"
              >
                <span className="text-[11px] text-[#64748B]">Today: </span>
                <span className="text-[11px] text-[#CBD5E1] font-medium">23 actions across 6 tools</span>
              </motion.div>

              {/* Results feed */}
              <div className="p-4 space-y-1">
                {agentResults.map((r) => (
                  <motion.div
                    key={r.tool}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: r.delay, duration: 0.4, ease }}
                    className="flex items-center gap-3 py-2 px-3 rounded-lg bg-white/[0.02]"
                  >
                    {r.done ? (
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                    ) : (
                      <Loader2 size={14} className="text-[#64748B] shrink-0 animate-spin" />
                    )}
                    <span className="text-[10px] text-[#64748B] font-semibold bg-white/[0.06] px-2 py-0.5 rounded shrink-0 min-w-[56px] text-center">
                      {r.tool}
                    </span>
                    <span className={`text-[12px] flex-1 truncate ${r.done ? 'text-[#CBD5E1]' : 'text-[#64748B]'}`}>
                      {r.result}
                    </span>
                    <span className={`text-[10px] shrink-0 ${r.done ? 'text-[#94A3B8]' : 'text-[#475569]'}`}>
                      {r.metric}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Approval prompt */}
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 3.2, duration: 0.4 }}
                className="mx-4 mb-4 flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-500/20 bg-amber-500/5"
              >
                <Bell size={12} className="text-amber-400 shrink-0" />
                <span className="text-[11px] text-[#CBD5E1]">2 actions need your approval</span>
                <span className="ml-auto text-[10px] text-[#14B8A6] font-medium flex items-center gap-1">Review <ArrowRight size={10} /></span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══ TOOL MARQUEE ═══ */}
      <section className="py-8 border-y border-black/[0.06] overflow-hidden">
        <div className="relative">
          <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-white to-transparent z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-white to-transparent z-10" />
          <div className="flex animate-marquee whitespace-nowrap">
            {[...allTools, ...allTools, ...allTools].map((tool, i) => (
              <span
                key={`${tool}-${i}`}
                className="inline-flex items-center mx-2 px-3 py-1.5 rounded-md border border-black/[0.06] bg-[#F8FAFC] text-[11px] text-[#64748B] font-medium shrink-0"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
        <p className="text-center text-[11px] text-[#94A3B8] mt-4">
          {allTools.length}+ tools your agent can open, navigate, and use. Through a real browser.
        </p>
      </section>

      {/* ═══ SOCIAL PROOF ═══ */}
      <section className="py-12">
        <div className="max-w-[800px] mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10"
          >
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="w-7 h-7 rounded-full border-2 border-white bg-gradient-to-br from-[#14B8A6]/40 to-[#6366F1]/40 flex items-center justify-center">
                    <Users size={10} className="text-white/80" />
                  </div>
                ))}
              </div>
              <span className="text-[13px] text-[#64748B]">
                <span className="text-[#1E293B] font-semibold">Early access</span> founders onboarding now
              </span>
            </div>
            <div className="hidden sm:block w-px h-5 bg-black/[0.08]" />
            <div className="flex items-center gap-2">
              <Image src="/images/openclaw-avatar.png" alt="" width={18} height={18} className="rounded-sm opacity-70" />
              <span className="text-[13px] text-[#64748B]">Built on <span className="text-[#1E293B] font-medium">OpenClaw</span></span>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="section-divider-light max-w-[1120px] mx-auto" />

      {/* ═══ TOOL GRID ═══ */}
      <section id="tools" className="py-24 md:py-32">
        <div className="max-w-[1120px] mx-auto px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="text-center mb-14"
          >
            <motion.p variants={fadeUp} className="text-[12px] font-semibold text-[#14B8A6] uppercase tracking-[0.15em] mb-4">
              Your tools, its workspace
            </motion.p>
            <motion.h2 variants={fadeUp} className="text-[30px] sm:text-[38px] md:text-[44px] font-extrabold tracking-tight leading-[1.1]" style={jakarta}>
              If it has a URL,{' '}
              <span className="text-[#94A3B8]">your agent can use it.</span>
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-[15px] text-[#64748B] max-w-lg mx-auto">
              No APIs. No integrations. Your agent opens a real browser and navigates your tools like a human would. Clicking, typing, reading screens.
            </motion.p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
          >
            {toolCategories.map((cat) => (
              <motion.div
                key={cat.label}
                variants={fadeUp}
                className="rounded-xl border border-black/[0.06] bg-[#F8FAFC] p-4 hover:border-[#14B8A6]/25 transition-colors"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: cat.color }} />
                  <span className="text-[11px] font-semibold text-[#1E293B] uppercase tracking-wide">{cat.label}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cat.tools.map((tool) => (
                    <span key={tool} className="text-[11px] text-[#64748B] bg-white px-2 py-0.5 rounded border border-black/[0.04]">
                      {tool}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="mt-8 text-center"
          >
            <div className="inline-flex items-center gap-3 px-5 py-3 rounded-xl border border-black/[0.06] bg-[#F8FAFC]">
              <Globe size={16} className="text-[#14B8A6]" />
              <span className="text-[13px] text-[#64748B]">
                <span className="text-[#1E293B] font-medium">Any tool with a URL works.</span> New tool? Just point the agent at it.
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="section-divider-light max-w-[1120px] mx-auto" />

      {/* ═══ SCENARIOS ═══ */}
      <section id="scenarios" className="py-24 md:py-32">
        <div className="max-w-[1120px] mx-auto px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="text-center mb-14"
          >
            <motion.p variants={fadeUp} className="text-[12px] font-semibold text-[#14B8A6] uppercase tracking-[0.15em] mb-4">
              See it in action
            </motion.p>
            <motion.h2 variants={fadeUp} className="text-[30px] sm:text-[38px] md:text-[44px] font-extrabold tracking-tight leading-[1.1]" style={jakarta}>
              One command.{' '}
              <span className="text-[#94A3B8]">Multiple tools. Done.</span>
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-[15px] text-[#64748B] max-w-lg mx-auto">
              These are real workflows your agent runs. Across multiple tools, autonomously, in hours not days.
            </motion.p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="grid lg:grid-cols-3 gap-5"
          >
            {scenarios.map((s) => {
              const Icon = s.icon;
              return (
                <motion.div
                  key={s.title}
                  variants={fadeUp}
                  className="rounded-xl border border-black/[0.06] bg-[#F8FAFC] overflow-hidden hover:border-[#14B8A6]/25 transition-colors duration-300"
                >
                  <div className="p-6 pb-4">
                    <div className="w-9 h-9 rounded-lg bg-[#F0FDFA] flex items-center justify-center mb-4">
                      <Icon size={17} className="text-[#14B8A6]" />
                    </div>
                    <h3 className="text-[17px] font-bold mb-1" style={jakarta}>{s.title}</h3>
                    <p className="text-[13px] text-[#64748B]">{s.desc}</p>
                  </div>
                  <div className="px-4 pb-4">
                    <div className="rounded-lg bg-white border border-black/[0.04] p-3 space-y-1">
                      {s.steps.map((step, i) => (
                        <div key={i} className="flex items-center gap-2 py-1">
                          <span className="text-[9px] text-[#64748B] font-medium bg-[#F0FDFA] px-1.5 py-0.5 rounded shrink-0 min-w-[72px] text-center whitespace-nowrap">
                            {step.tool}
                          </span>
                          <span className="text-[11px] text-[#64748B] truncate">{step.action}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═══ */}
      <section id="how-it-works" className="py-24 md:py-32 bg-[#F8FAFC]">
        <div className="max-w-[900px] mx-auto px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="text-center mb-14"
          >
            <motion.p variants={fadeUp} className="text-[12px] font-semibold text-[#14B8A6] uppercase tracking-[0.15em] mb-4">
              Get started
            </motion.p>
            <motion.h2 variants={fadeUp} className="text-[30px] sm:text-[38px] md:text-[44px] font-extrabold tracking-tight leading-[1.1]" style={jakarta}>
              Sign up. Get results.{' '}
              <span className="text-[#94A3B8]">In five minutes.</span>
            </motion.h2>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="relative"
          >
            <div className="hidden md:block absolute top-[52px] left-[16.67%] right-[16.67%] h-px bg-gradient-to-r from-transparent via-[#14B8A6]/25 to-transparent" />
            <div className="grid md:grid-cols-3 gap-10 md:gap-6">
              {steps.map((s) => (
                <motion.div key={s.n} variants={fadeUp} className="text-center">
                  <div className="inline-flex items-center justify-center w-[60px] h-[60px] rounded-2xl bg-[#F0FDFA] border border-[#14B8A6]/20 mb-6 relative z-10">
                    <span className="text-xl font-extrabold text-[#14B8A6]" style={jakarta}>{s.n}</span>
                  </div>
                  <h3 className="text-[17px] font-bold mb-2" style={jakarta}>{s.title}</h3>
                  <p className="text-[14px] text-[#64748B] leading-relaxed max-w-[260px] mx-auto">{s.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══ WHY DIFFERENT ═══ */}
      <section className="py-24 md:py-32">
        <div className="max-w-[1120px] mx-auto px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="text-center mb-14"
          >
            <motion.p variants={fadeUp} className="text-[12px] font-semibold text-[#14B8A6] uppercase tracking-[0.15em] mb-4">
              Why it&apos;s different
            </motion.p>
            <motion.h2 variants={fadeUp} className="text-[30px] sm:text-[38px] md:text-[44px] font-extrabold tracking-tight leading-[1.1]" style={jakarta}>
              Not a tool.{' '}
              <span className="text-[#94A3B8]">A worker.</span>
            </motion.h2>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid md:grid-cols-3 gap-5"
          >
            {[
              {
                icon: MousePointer,
                title: 'Real browser, real tools',
                desc: 'Opens HubSpot, Canva, LinkedIn, Mailchimp. Any tool with a URL. Clicks, types, navigates. No APIs needed.',
              },
              {
                icon: Zap,
                title: 'Works before you ask',
                desc: 'Signs up and starts immediately. Researches your company, finds leads, drafts outreach, creates content. You approve.',
              },
              {
                icon: Brain,
                title: 'Learns your stack',
                desc: 'Switch to Pipedrive? Start using ConvertKit? It figures it out. You never reconfigure anything.',
              },
            ].map((d) => {
              const Icon = d.icon;
              return (
                <motion.div
                  key={d.title}
                  variants={fadeUp}
                  className="rounded-xl border border-black/[0.06] bg-[#F8FAFC] p-7 hover:border-[#14B8A6]/25 transition-colors duration-300"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#F0FDFA] flex items-center justify-center mb-5">
                    <Icon size={20} className="text-[#14B8A6]" />
                  </div>
                  <h3 className="text-[17px] font-bold mb-2" style={jakarta}>{d.title}</h3>
                  <p className="text-[14px] text-[#64748B] leading-relaxed">{d.desc}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      <div className="section-divider-light max-w-[1120px] mx-auto" />

      {/* ═══ PRICING ═══ */}
      <section id="pricing" className="py-24 md:py-32">
        <div className="max-w-[1000px] mx-auto px-6">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="text-center mb-14"
          >
            <motion.p variants={fadeUp} className="text-[12px] font-semibold text-[#14B8A6] uppercase tracking-[0.15em] mb-4">
              Pricing
            </motion.p>
            <motion.h2 variants={fadeUp} className="text-[30px] sm:text-[38px] md:text-[44px] font-extrabold tracking-tight leading-[1.1]" style={jakarta}>
              One price.{' '}
              <span className="text-[#94A3B8]">Everything included.</span>
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-[15px] text-[#64748B] max-w-md mx-auto">
              A marketing hire costs $5,000+/mo. A sales rep costs $6,000+/mo.
            </motion.p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease }}
            className="max-w-[480px] mx-auto"
          >
            <div className="rounded-2xl border-2 border-[#14B8A6]/30 bg-[#F0FDFA] p-8 shadow-[0_0_60px_-12px_rgba(20,184,166,0.12)]">
              <div className="flex items-center gap-2 mb-6">
                <span className="text-[10px] font-bold text-[#14B8A6] uppercase tracking-[0.15em] bg-[#14B8A6]/10 px-2.5 py-1 rounded-full">Founding member</span>
                <span className="text-[10px] text-[#94A3B8]">First 100 spots</span>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-[48px] font-extrabold tracking-tight" style={jakarta}>$99</span>
                <span className="text-[16px] text-[#94A3B8]">/mo</span>
              </div>
              <p className="text-[13px] text-[#64748B] mt-1 mb-1">Your AI employee. Full power. No limits.</p>
              <p className="text-[11px] text-[#94A3B8] mb-8">Increases to $249/mo after founding spots fill up.</p>

              <ul className="space-y-3 mb-8">
                {foundingFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[#14B8A6] mt-0.5 shrink-0" />
                    <span className="text-[14px] text-[#1E293B]">{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/sign-up"
                className="block w-full py-3 rounded-xl text-center text-[15px] font-semibold bg-[#14B8A6] text-white hover:bg-[#0D9488] transition-all shadow-[0_0_24px_-4px_rgba(20,184,166,0.4)]"
              >
                Get your agent
              </Link>

              <p className="text-center text-[12px] text-[#94A3B8] mt-4">
                7-day money-back guarantee. Cancel anytime.
              </p>
            </div>

            <p className="text-center text-[12px] text-[#94A3B8] mt-6">
              Need multiple seats or custom setup? <Link href="#" className="text-[#14B8A6] hover:underline">Talk to us</Link>
            </p>
          </motion.div>
        </div>
      </section>

      <div className="section-divider-light max-w-[1120px] mx-auto" />

      {/* ═══ FINAL CTA ═══ */}
      <section className="py-28 md:py-40 bg-[#F8FAFC]">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="flex flex-col items-center"
          >
            <motion.h2
              variants={fadeUp}
              className="text-[30px] sm:text-[38px] md:text-[44px] font-extrabold tracking-tight leading-[1.15]"
              style={jakarta}
            >
              Stop hiring tools.{' '}
              <span className="gradient-text">Hire a worker.</span>
            </motion.h2>

            <motion.p variants={fadeUp} className="mt-5 text-[15px] text-[#64748B] max-w-md">
              One agent. Fifty tools. Outbound, content, video, ads, CRM. Running while you sleep.
            </motion.p>

            <motion.div variants={fadeUp} className="mt-10">
              <Link
                href="/sign-up"
                className="h-12 px-7 inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] text-white font-semibold text-[15px] hover:bg-[#0D9488] transition-all shadow-[0_0_32px_-6px_rgba(20,184,166,0.45)]"
              >
                Get your agent <ArrowRight size={16} />
              </Link>
            </motion.div>

            <motion.p variants={fadeUp} className="mt-4 text-[13px] text-[#94A3B8]">
              $99/mo founding rate &middot; 7-day money-back guarantee
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* ═══ FOOTER ═══ */}
      <footer className="border-t border-black/[0.06]">
        <div className="max-w-[1120px] mx-auto px-6 py-14">
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-10">
            <div className="sm:col-span-2 md:col-span-1">
              <div className="flex items-center gap-2.5 mb-3">
                <Image src="/images/logo.png" alt="SalesParrot" width={26} height={26} className="rounded-md" />
                <span className="text-[14px] font-bold" style={jakarta}>SalesParrot</span>
              </div>
              <p className="text-[13px] text-[#64748B] leading-relaxed max-w-[220px] mb-4">
                Your AI employee for sales &amp; marketing. 50+ tools. One agent.
              </p>
              <div className="flex items-center gap-4">
                {[
                  { icon: Twitter, label: 'Twitter' },
                  { icon: Linkedin, label: 'LinkedIn' },
                  { icon: Github, label: 'GitHub' },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <a key={s.label} href="#" aria-label={s.label} className="text-[#94A3B8] hover:text-[#1E293B] transition-colors">
                      <Icon size={16} />
                    </a>
                  );
                })}
              </div>
            </div>
            <div>
              <h4 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.12em] mb-4">Product</h4>
              <ul className="space-y-2.5">
                {['Tools', 'Use cases', 'Pricing', 'Changelog'].map((l) => (
                  <li key={l}><Link href="#" className="text-[13px] text-[#64748B] hover:text-[#1E293B] transition-colors">{l}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.12em] mb-4">Company</h4>
              <ul className="space-y-2.5">
                {['About', 'Blog', 'Careers', 'Contact'].map((l) => (
                  <li key={l}><Link href="#" className="text-[13px] text-[#64748B] hover:text-[#1E293B] transition-colors">{l}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-[0.12em] mb-4">Legal</h4>
              <ul className="space-y-2.5">
                {['Privacy', 'Terms', 'Security'].map((l) => (
                  <li key={l}><Link href="#" className="text-[13px] text-[#64748B] hover:text-[#1E293B] transition-colors">{l}</Link></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-6 border-t border-black/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[11px] text-[#94A3B8]">&copy; {new Date().getFullYear()} SalesParrot. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                Built on
                <Image src="/images/openclaw-avatar.png" alt="" width={12} height={12} className="rounded-sm opacity-50" />
                <span className="font-medium text-[#64748B]">OpenClaw</span>
              </span>
              <span className="w-px h-3 bg-black/[0.06]" />
              <Link href="#" className="text-[11px] text-[#94A3B8] hover:text-[#1E293B] transition-colors">Privacy</Link>
              <Link href="#" className="text-[11px] text-[#94A3B8] hover:text-[#1E293B] transition-colors">Terms</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
