import { defineConfig } from 'drizzle-kit';

const url = process.env['DATABASE_URL'] ?? 'postgresql://gtm:gtm_password@localhost:5432/gtm_agent';
const isRemote = url.includes('supabase.com') || url.includes('neon.tech');

export default defineConfig({
  schema: './dist/schema/*.js',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url,
    ssl: isRemote ? 'require' : false,
  },
});
