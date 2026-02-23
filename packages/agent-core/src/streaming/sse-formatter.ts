/**
 * SSE Formatter
 *
 * Formats AgentEvents as Server-Sent Event messages.
 */
import type { AgentEvent } from './event-emitter.js';

/**
 * Format an AgentEvent as an SSE message string.
 * SSE format: `event: <type>\ndata: <json>\n\n`
 */
export function formatSSE(event: AgentEvent): string {
  const data = JSON.stringify({
    type: event.type,
    runId: event.runId,
    timestamp: event.timestamp,
    data: event.data,
  });

  return `event: ${event.type}\ndata: ${data}\n\n`;
}

/**
 * Format a keepalive/heartbeat SSE message.
 */
export function formatSSEHeartbeat(): string {
  return `: heartbeat ${Date.now()}\n\n`;
}

/**
 * Format an SSE connection opened message.
 */
export function formatSSEConnected(runId: string): string {
  const data = JSON.stringify({
    type: 'connected',
    runId,
    timestamp: new Date().toISOString(),
  });

  return `event: connected\ndata: ${data}\n\n`;
}
