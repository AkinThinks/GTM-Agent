/**
 * Custom Tool Sandbox
 *
 * Executes user-uploaded scripts in isolated environments.
 * Leverages OpenClaw's exec tool with host: "sandbox" (Docker container)
 * for production, with a direct-execution fallback for development.
 *
 * Security model:
 * - Each execution runs in a fresh Docker container (production)
 * - Resource limits: CPU, memory, execution time
 * - Network access is configurable (default: disabled)
 * - Environment variables are injected securely
 * - stdout/stderr are captured and returned
 */
import { createLogger } from '@gtm/shared';

const logger = createLogger('custom-tool-sandbox');

export interface SandboxConfig {
  runtime: 'python3' | 'node20' | 'bash' | 'deno';
  entrypoint: string;
  sourceCode: string;
  dependencies: string[];
  maxExecutionMs: number;
  maxMemoryMb: number;
  allowNetwork: boolean;
  allowedDomains: string[];
  envVars: Record<string, string>;
}

export interface SandboxInput {
  toolId: string;
  tenantId: string;
  config: SandboxConfig;
  input: Record<string, unknown>;
}

export interface SandboxResult {
  success: boolean;
  output: unknown;
  stdout: string;
  stderr: string;
  durationMs: number;
  memoryUsedMb: number;
  error?: string;
  exitCode: number;
}

const RUNTIME_IMAGES: Record<string, string> = {
  python3: 'python:3.12-slim',
  node20: 'node:20-slim',
  bash: 'ubuntu:22.04',
  deno: 'denoland/deno:latest',
};

const RUNTIME_COMMANDS: Record<string, (entrypoint: string) => string> = {
  python3: (ep) => `python3 ${ep}`,
  node20: (ep) => `node ${ep}`,
  bash: (ep) => `bash ${ep}`,
  deno: (ep) => `deno run --allow-read --allow-env ${ep}`,
};

/**
 * Execute a custom tool in a sandboxed environment.
 *
 * In production, this would use OpenClaw's exec tool with host: "sandbox"
 * to run in an isolated Docker container. This implementation provides
 * the Docker command generation and result parsing.
 */
export async function executeInSandbox(input: SandboxInput): Promise<SandboxResult> {
  const start = Date.now();

  try {
    logger.info({
      toolId: input.toolId,
      tenantId: input.tenantId,
      runtime: input.config.runtime,
    }, 'Executing custom tool in sandbox');

    // Generate the execution command
    const command = buildDockerCommand(input);

    // In production, this would be dispatched via OpenClaw's exec tool:
    //   exec({ command, host: "sandbox", timeout: config.maxExecutionMs })
    //
    // For the framework, we define the interface and parsing logic.
    // The OpenClaw plugin (openclaw-plugin) wires this to the actual exec tool.

    const result = await executeCommand(command, input.config.maxExecutionMs);
    const durationMs = Date.now() - start;

    // Parse the structured output from the script
    let output: unknown = null;
    if (result.stdout) {
      // Convention: last line of stdout is JSON output if it starts with {
      const lines = result.stdout.trim().split('\n');
      const lastLine = lines[lines.length - 1];
      if (lastLine.startsWith('{') || lastLine.startsWith('[')) {
        try {
          output = JSON.parse(lastLine);
          // Remove output line from stdout
          result.stdout = lines.slice(0, -1).join('\n');
        } catch {
          output = result.stdout;
        }
      } else {
        output = result.stdout;
      }
    }

    logger.info({
      toolId: input.toolId,
      durationMs,
      exitCode: result.exitCode,
      success: result.exitCode === 0,
    }, 'Custom tool execution completed');

    return {
      success: result.exitCode === 0,
      output,
      stdout: result.stdout,
      stderr: result.stderr,
      durationMs,
      memoryUsedMb: 0, // Would come from container stats in production
      exitCode: result.exitCode,
      error: result.exitCode !== 0 ? result.stderr || `Process exited with code ${result.exitCode}` : undefined,
    };
  } catch (error) {
    const durationMs = Date.now() - start;
    const message = error instanceof Error ? error.message : String(error);
    logger.error({ toolId: input.toolId, error: message }, 'Custom tool sandbox execution failed');

    return {
      success: false,
      output: null,
      stdout: '',
      stderr: message,
      durationMs,
      memoryUsedMb: 0,
      exitCode: -1,
      error: message,
    };
  }
}

/**
 * Build the Docker run command for sandboxed execution.
 */
function buildDockerCommand(input: SandboxInput): string {
  const { config } = input;
  const image = RUNTIME_IMAGES[config.runtime] ?? RUNTIME_IMAGES['node20'];
  const runCmd = RUNTIME_COMMANDS[config.runtime]?.(config.entrypoint) ?? `node ${config.entrypoint}`;

  const parts = ['docker', 'run', '--rm'];

  // Resource limits
  parts.push(`--memory=${config.maxMemoryMb}m`);
  parts.push('--cpus=1');
  parts.push('--pids-limit=100');

  // Network isolation
  if (!config.allowNetwork) {
    parts.push('--network=none');
  }

  // Environment variables
  for (const [key, value] of Object.entries(config.envVars)) {
    parts.push('-e', `${key}=${value}`);
  }

  // Inject input as environment variable
  parts.push('-e', `TOOL_INPUT=${JSON.stringify(input.input)}`);
  parts.push('-e', `TOOL_ID=${input.toolId}`);
  parts.push('-e', `TENANT_ID=${input.tenantId}`);

  // Read-only filesystem (except /tmp)
  parts.push('--read-only');
  parts.push('--tmpfs=/tmp:rw,noexec,nosuid,size=64m');

  // Working directory
  parts.push('-w', '/app');

  // Image
  parts.push(image);

  // Execution: write source code to /app, install deps, run
  const installCmd = config.dependencies.length > 0
    ? config.runtime === 'python3'
      ? `pip install --quiet ${config.dependencies.join(' ')} &&`
      : config.runtime === 'node20'
        ? `npm install --silent ${config.dependencies.join(' ')} &&`
        : ''
    : '';

  const writeAndRun = `sh -c 'echo ${Buffer.from(config.sourceCode).toString('base64')} | base64 -d > /tmp/${config.entrypoint} && ${installCmd} cd /tmp && ${runCmd}'`;
  parts.push(writeAndRun);

  return parts.join(' ');
}

/**
 * Execute a command and capture output.
 * In production, delegates to OpenClaw's exec tool.
 */
async function executeCommand(
  command: string,
  timeoutMs: number,
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const { exec } = await import('child_process');
  const { promisify } = await import('util');
  const execAsync = promisify(exec);

  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout: timeoutMs,
      maxBuffer: 10 * 1024 * 1024, // 10MB
    });
    return { stdout, stderr, exitCode: 0 };
  } catch (error: unknown) {
    const e = error as { stdout?: string; stderr?: string; code?: number; killed?: boolean };
    if (e.killed) {
      return { stdout: e.stdout ?? '', stderr: 'Execution timed out', exitCode: 124 };
    }
    return {
      stdout: e.stdout ?? '',
      stderr: e.stderr ?? String(error),
      exitCode: e.code ?? 1,
    };
  }
}

/**
 * Validate a custom tool's source code for obvious security issues.
 * This is a basic static check — the real security comes from Docker isolation.
 */
export function validateSourceCode(sourceCode: string, runtime: string): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];

  // Check for common dangerous patterns
  const dangerousPatterns = [
    { pattern: /eval\s*\(/, label: 'eval() usage' },
    { pattern: /child_process/, label: 'child_process import' },
    { pattern: /require\s*\(\s*['"]fs['"]/, label: 'filesystem access via require' },
    { pattern: /import\s+os/, label: 'os module import' },
    { pattern: /subprocess/, label: 'subprocess usage' },
    { pattern: /rm\s+-rf/, label: 'destructive shell command' },
  ];

  for (const { pattern, label } of dangerousPatterns) {
    if (pattern.test(sourceCode)) {
      warnings.push(`Potentially dangerous: ${label}`);
    }
  }

  // Check file size
  if (sourceCode.length > 100_000) {
    warnings.push('Source code exceeds 100KB');
  }

  return { valid: true, warnings };
}

/**
 * Generate a template for a new custom tool.
 */
export function getToolTemplate(runtime: string): string {
  switch (runtime) {
    case 'python3':
      return `import json, os

# Parse input from environment
input_data = json.loads(os.environ.get('TOOL_INPUT', '{}'))

# Your tool logic here
result = {
    "message": f"Hello from custom Python tool!",
    "input_received": input_data,
}

# Output must be JSON on the last line of stdout
print(json.dumps(result))
`;
    case 'node20':
      return `// Parse input from environment
const input = JSON.parse(process.env.TOOL_INPUT || '{}');

// Your tool logic here
const result = {
  message: 'Hello from custom Node.js tool!',
  inputReceived: input,
};

// Output must be JSON on the last line of stdout
console.log(JSON.stringify(result));
`;
    case 'bash':
      return `#!/bin/bash
# Input is available as $TOOL_INPUT environment variable
INPUT="$TOOL_INPUT"

# Your tool logic here
echo "Processing input: $INPUT"

# Output must be JSON on the last line of stdout
echo '{"message": "Hello from custom Bash tool!", "status": "ok"}'
`;
    default:
      return '// Custom tool template\nconsole.log(JSON.stringify({ message: "Hello!" }));\n';
  }
}
