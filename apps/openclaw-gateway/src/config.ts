import * as fs from 'node:fs';
import * as path from 'node:path';
import { createLogger } from '@gtm/shared';

const logger = createLogger('openclaw-config');

export interface OpenClawConfig {
  name: string;
  description: string;
  port: number;
  plugins: {
    load: {
      paths: string[];
    };
  };
  agents: {
    list: Array<{
      id: string;
      name: string;
      model: string;
      tools?: { allow?: string[] };
    }>;
    mapping?: Record<string, { workspace?: string; model?: string }>;
  };
  channels: Record<string, { enabled: boolean; [key: string]: unknown }>;
  llm: {
    provider: string;
    model: string;
  };
  gateway?: {
    reload?: { mode?: string };
  };
  logging: {
    level: string;
    format: string;
  };
}

/**
 * Loads the openclaw.json config file and resolves environment variable
 * placeholders (${VAR_NAME} syntax).
 */
export function loadConfig(configPath?: string): OpenClawConfig {
  const resolvedPath = configPath ?? path.resolve(
    path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')),
    '..',
    'openclaw.json',
  );

  logger.info({ configPath: resolvedPath }, 'Loading OpenClaw config');

  const rawJson = fs.readFileSync(resolvedPath, 'utf-8');

  // Replace ${ENV_VAR} placeholders with actual environment values
  const resolved = rawJson.replace(/\$\{(\w+)\}/g, (_match, varName: string) => {
    return process.env[varName] ?? '';
  });

  const parsed = JSON.parse(resolved) as Record<string, unknown>;

  // Derive llm from agents if not explicitly set
  const agents = parsed['agents'] as OpenClawConfig['agents'] | undefined;
  const firstAgent = agents?.list?.[0];
  const modelStr = firstAgent?.model ?? 'kimi-k2.5';
  const hasProvider = modelStr.includes('/');
  const modelParts = hasProvider ? modelStr.split('/') : ['kimi', modelStr];

  const config: OpenClawConfig = {
    name: (parsed['name'] as string) ?? 'gtm-agent',
    description: (parsed['description'] as string) ?? '',
    port: (parsed['port'] as number) ?? 18789,
    plugins: (parsed['plugins'] as OpenClawConfig['plugins']) ?? { load: { paths: [] } },
    agents: agents ?? { list: [] },
    channels: (parsed['channels'] as Record<string, { enabled: boolean }>) ?? {},
    llm: {
      provider: modelParts[0] ?? 'kimi',
      model: modelParts[1] ?? 'kimi-k2.5',
    },
    gateway: parsed['gateway'] as OpenClawConfig['gateway'],
    logging: (parsed['logging'] as OpenClawConfig['logging']) ?? { level: 'info', format: 'json' },
  };

  return config;
}
