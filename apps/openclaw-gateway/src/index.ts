import { spawn } from 'node:child_process';
import * as path from 'node:path';
import { createLogger } from '@gtm/shared';
import { loadConfig } from './config.js';

const logger = createLogger('openclaw-gateway');

/**
 * OpenClaw Gateway entry point.
 *
 * OpenClaw is a CLI-first application. This script:
 * 1. Loads our openclaw.json config
 * 2. Spawns the `openclaw gateway` process
 * 3. OpenClaw discovers the GTM plugin, calls register(api), and tools become available
 * 4. WebChat is served at http://127.0.0.1:{port}/
 */
async function main(): Promise<void> {
  const config = loadConfig();

  const port = config.port.toString();
  const configPath = path.resolve(
    path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')),
    '..',
    'openclaw.json',
  );

  logger.info(
    {
      port: config.port,
      pluginPaths: config.plugins.load.paths,
      channels: Object.entries(config.channels)
        .filter(([, ch]) => ch.enabled)
        .map(([name]) => name),
    },
    'Starting OpenClaw gateway',
  );

  console.log('\n=== GTM Agent — OpenClaw Gateway ===\n');
  console.log(`Port: ${config.port}`);
  console.log(`LLM: ${config.llm.provider}/${config.llm.model}`);
  console.log(`Plugins: ${config.plugins.load.paths.join(', ')}`);
  console.log(
    `Channels: ${Object.entries(config.channels)
      .filter(([, ch]) => ch.enabled)
      .map(([name]) => name)
      .join(', ') || 'webchat only'}`,
  );
  console.log(`\nWebChat: http://127.0.0.1:${config.port}/`);
  console.log('Starting OpenClaw gateway process...\n');

  // Spawn the OpenClaw gateway as a child process
  const gateway = spawn('npx', ['openclaw', 'gateway', '--port', port, '--verbose'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      OPENCLAW_CONFIG_PATH: configPath,
      OPENCLAW_GATEWAY_PORT: port,
    },
    shell: true,
  });

  gateway.on('error', (err) => {
    logger.fatal({ err }, 'Failed to spawn OpenClaw gateway');
    console.error('\nFailed to start OpenClaw gateway.');
    console.error('Make sure OpenClaw is installed: npm install -g openclaw');
    process.exit(1);
  });

  gateway.on('exit', (code) => {
    logger.info({ code }, 'OpenClaw gateway exited');
    process.exit(code ?? 0);
  });

  // Forward SIGINT/SIGTERM to child
  process.on('SIGINT', () => gateway.kill('SIGINT'));
  process.on('SIGTERM', () => gateway.kill('SIGTERM'));
}

main().catch((err) => {
  logger.fatal({ err }, 'Failed to start OpenClaw gateway');
  process.exit(1);
});
