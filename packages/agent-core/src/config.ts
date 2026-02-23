import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().default('redis://localhost:6379'),

  // LLM Provider (OpenAI-compatible API)
  LLM_API_KEY: z.string().min(1),
  LLM_BASE_URL: z.string().default('https://api.moonshot.ai/v1'),
  LLM_PROVIDER: z.enum(['kimi', 'openai', 'anthropic']).default('kimi'),

  COMPOSIO_API_KEY: z.string().default(''),

  HUBSPOT_API_KEY: z.string().default(''),
  APOLLO_API_KEY: z.string().default(''),

  SENDGRID_API_KEY: z.string().default(''),
  SENDGRID_FROM_EMAIL: z.string().email().default('agent@example.com'),
  SENDGRID_FROM_NAME: z.string().default('GTM Agent'),

  AGENT_WORKER_PORT: z.string().default('3001'),
  PLANNER_MODEL: z.string().default('kimi-k2.5'),
  REVIEWER_MODEL: z.string().default('kimi-k2.5'),
  COMPLEX_MODEL: z.string().default('kimi-k2.5'),
});

export type AppConfig = z.infer<typeof envSchema>;

let _config: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!_config) {
    _config = envSchema.parse(process.env);
  }
  return _config;
}

export function getConfigSafe(): AppConfig | null {
  try {
    return getConfig();
  } catch {
    return null;
  }
}
