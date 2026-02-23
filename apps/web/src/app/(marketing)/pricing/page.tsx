'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';

const ease = [0.22, 1, 0.36, 1] as const;

const featureLabels: Record<string, string> = {
  basic_tools: 'Basic Tools (HubSpot, Apollo)',
  webchat: 'WebChat Channel',
  slack: 'Slack Channel',
  whatsapp: 'WhatsApp Channel',
  telegram: 'Telegram Channel',
  discord: 'Discord Channel',
  campaigns: 'Campaign Automation',
  playbooks: 'Playbook Engine',
  analytics: 'Advanced Analytics',
  custom_models: 'Custom AI Models',
  sso: 'SSO / SAML',
  audit_log: 'Audit Log',
};

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);
  const plans = trpc.billing.plans.useQuery();

  return (
    <section className="py-20 md:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="text-center mb-16"
        >
          <span className="inline-block text-xs font-bold text-[#14B8A6] uppercase tracking-wider mb-3">Pricing</span>
          <h1
            className="text-4xl md:text-5xl font-bold mb-4 tracking-tight text-[#1E293B]"
            style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}
          >
            Simple, transparent pricing
          </h1>
          <p className="text-lg text-[#64748B] max-w-2xl mx-auto mb-8">
            Start free, scale as you grow. Every plan includes the AI agent brain, multi-channel messaging, and CRM integrations.
          </p>

          {/* Billing toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-black/[0.06]">
            <button
              onClick={() => setAnnual(false)}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${!annual ? 'bg-[#14B8A6] text-white shadow-md shadow-[#14B8A6]/20' : 'text-[#64748B] hover:text-[#1E293B]'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${annual ? 'bg-[#14B8A6] text-white shadow-md shadow-[#14B8A6]/20' : 'text-[#64748B] hover:text-[#1E293B]'}`}
            >
              Annual <span className="text-emerald-600 text-xs ml-1 font-bold">-20%</span>
            </button>
          </div>
        </motion.div>

        {/* Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.data?.map((plan, i) => {
            const price = plan.priceMonthly;
            const displayPrice = price < 0 ? null : annual ? Math.round(price * 0.8) : price;
            const isPopular = plan.id === 'pro';

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.1, ease }}
                className={`relative rounded-2xl p-6 flex flex-col transition-all duration-300 hover:-translate-y-1 ${
                  isPopular
                    ? 'border-2 border-[#14B8A6]/40 bg-white shadow-lg shadow-[#14B8A6]/10'
                    : 'border border-black/[0.06] bg-white shadow-sm hover:shadow-md'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#14B8A6] text-white text-xs font-bold shadow-lg shadow-[#14B8A6]/30">
                    Most Popular
                  </div>
                )}

                <h3 className="text-lg font-bold mb-1 text-[#1E293B]" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>{plan.name}</h3>

                <div className="mb-6">
                  {displayPrice !== null ? (
                    <div className="flex items-end gap-1">
                      <span className="text-4xl font-extrabold text-[#1E293B]">${displayPrice}</span>
                      <span className="text-[#94A3B8] text-sm mb-1 font-medium">/mo</span>
                    </div>
                  ) : (
                    <span className="text-3xl font-extrabold text-[#1E293B]">Custom</span>
                  )}
                </div>

                <div className="space-y-3 mb-8 flex-1">
                  <LimitRow label="Agent Runs" value={plan.limits.maxRunsPerMonth} />
                  <LimitRow label="Tokens / month" value={plan.limits.maxTokensPerMonth} />
                  <LimitRow label="Integrations" value={plan.limits.maxIntegrations} />
                  <LimitRow label="Contacts" value={plan.limits.maxContacts} />

                  <div className="pt-3 border-t border-black/[0.06] space-y-2">
                    {plan.limits.features.map((f: string) => (
                      <div key={f} className="flex items-center gap-2 text-sm">
                        <Check size={14} className="text-[#14B8A6] shrink-0" />
                        <span className="text-[#64748B]">{featureLabels[f] ?? f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  href={plan.id === 'free' ? '/sign-up' : plan.id === 'enterprise' ? '#contact' : '/sign-up'}
                  className={`block text-center py-3 rounded-xl font-semibold text-sm transition-all ${
                    isPopular
                      ? 'bg-[#14B8A6] text-white hover:bg-[#0D9488] shadow-md shadow-[#14B8A6]/20'
                      : 'border border-black/10 text-[#1E293B] hover:border-[#14B8A6] hover:text-[#14B8A6]'
                  }`}
                >
                  {plan.id === 'free' ? 'Get Started Free' : plan.id === 'enterprise' ? 'Contact Sales' : 'Start Trial'}
                </Link>
              </motion.div>
            );
          })}
        </div>

        {/* FAQ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease }}
          className="mt-20 max-w-2xl mx-auto"
        >
          <h2 className="text-2xl font-bold text-center mb-8 text-[#1E293B]" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
            Frequently asked questions
          </h2>
          <div className="space-y-0">
            {[
              { q: 'What counts as an agent run?', a: 'Each time the AI agent processes a request end-to-end (plan, execute, review) counts as one run. Simple queries that don\'t invoke tools are free.' },
              { q: 'Can I change plans anytime?', a: 'Yes. Upgrade instantly, downgrade at the end of your billing period. No long-term contracts.' },
              { q: 'Is there a free trial?', a: 'The Free plan is forever free with 50 runs/month. Paid plans include a 14-day trial with full access.' },
              { q: 'Do you store my CRM credentials?', a: 'API keys are AES-256 encrypted at rest and stored per-tenant with row-level security. They never leave your infrastructure.' },
            ].map((faq) => (
              <div key={faq.q} className="border-b border-black/[0.06] py-5">
                <h4 className="font-semibold mb-2 text-[15px] text-[#1E293B]">{faq.q}</h4>
                <p className="text-sm text-[#64748B] leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function LimitRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-[#64748B]">{label}</span>
      <span className="font-semibold text-[#1E293B]">{value < 0 ? 'Unlimited' : value.toLocaleString()}</span>
    </div>
  );
}
