/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@gtm/shared', '@gtm/db', '@gtm/agent-core', '@gtm/tool-integrations'],
  serverExternalPackages: ['pg', 'drizzle-orm', 'pino'],
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Type checking done separately via typecheck script
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
