/**
 * Agent Event Bus
 *
 * Pub/sub event system for real-time agent activity streaming.
 * Graph nodes emit events → SSE endpoint subscribes → frontend renders live.
 */
import { EventEmitter } from 'events';
import { createLogger } from '@gtm/shared';

const logger = createLogger('agent-event-bus');

export type AgentEventType =
  | 'run.started'
  | 'plan.created'
  | 'step.started'
  | 'step.completed'
  | 'step.failed'
  | 'tool.called'
  | 'tool.result'
  | 'review.completed'
  | 'approval.requested'
  | 'approval.resolved'
  | 'run.completed'
  | 'run.failed'
  | 'llm.streaming';

export interface AgentEvent {
  type: AgentEventType;
  runId: string;
  tenantId: string;
  timestamp: string;
  data: Record<string, unknown>;
}

class AgentEventBus extends EventEmitter {
  emitEvent(payload: AgentEvent): boolean {
    return super.emit('agent-event', payload);
  }

  onEvent(listener: (payload: AgentEvent) => void): this {
    return super.on('agent-event', listener);
  }

  offEvent(listener: (payload: AgentEvent) => void): this {
    return super.off('agent-event', listener);
  }
}

// Singleton event bus — shared across the process
const bus = new AgentEventBus();
bus.setMaxListeners(1000); // Support many concurrent SSE connections

export function getEventBus(): AgentEventBus {
  return bus;
}

/**
 * Emit an agent event to all subscribers.
 */
export function emitAgentEvent(
  type: AgentEventType,
  runId: string,
  tenantId: string,
  data: Record<string, unknown> = {},
): void {
  const event: AgentEvent = {
    type,
    runId,
    tenantId,
    timestamp: new Date().toISOString(),
    data,
  };

  logger.debug({ type, runId }, 'Agent event emitted');
  bus.emitEvent(event);
}

/**
 * Subscribe to events for a specific run.
 * Returns an unsubscribe function.
 */
export function subscribeToRun(
  runId: string,
  tenantId: string,
  callback: (event: AgentEvent) => void,
): () => void {
  const listener = (event: AgentEvent) => {
    if (event.runId === runId && event.tenantId === tenantId) {
      callback(event);
    }
  };

  bus.onEvent(listener);

  return () => {
    bus.offEvent(listener);
  };
}

/**
 * Subscribe to all events for a tenant (for dashboard live feed).
 * Returns an unsubscribe function.
 */
export function subscribeToTenant(
  tenantId: string,
  callback: (event: AgentEvent) => void,
): () => void {
  const listener = (event: AgentEvent) => {
    if (event.tenantId === tenantId) {
      callback(event);
    }
  };

  bus.onEvent(listener);

  return () => {
    bus.offEvent(listener);
  };
}
