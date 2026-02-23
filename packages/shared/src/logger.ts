import pino from 'pino';

export interface LogContext {
  tenantId?: string;
  runId?: string;
  toolId?: string;
  userId?: string;
}

const baseLogger = pino({
  level: process.env['LOG_LEVEL'] ?? 'info',
  transport:
    process.env['NODE_ENV'] === 'development'
      ? { target: 'pino/file', options: { destination: 1 } }
      : undefined,
  formatters: {
    level(label: string) {
      return { level: label };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export function createLogger(name: string, context?: LogContext): pino.Logger {
  return baseLogger.child({ name, ...context });
}

export const logger = baseLogger;
