'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

export interface AgentStreamEvent {
  type: string;
  runId: string;
  timestamp: string;
  data: Record<string, unknown>;
}

export interface UseAgentStreamResult {
  events: AgentStreamEvent[];
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  latestEvent: AgentStreamEvent | null;
  clearEvents: () => void;
}

/**
 * React hook for subscribing to real-time agent activity via SSE.
 *
 * Usage:
 *   const { events, status, latestEvent } = useAgentStream(runId);
 */
export function useAgentStream(runId: string | null): UseAgentStreamResult {
  const [events, setEvents] = useState<AgentStreamEvent[]>([]);
  const [status, setStatus] = useState<UseAgentStreamResult['status']>('disconnected');
  const eventSourceRef = useRef<EventSource | null>(null);

  const clearEvents = useCallback(() => setEvents([]), []);

  useEffect(() => {
    if (!runId) {
      setStatus('disconnected');
      return;
    }

    setStatus('connecting');

    const es = new EventSource(`/api/agent/stream?runId=${encodeURIComponent(runId)}`);
    eventSourceRef.current = es;

    es.addEventListener('connected', (e) => {
      setStatus('connected');
    });

    // Listen for all agent event types
    const eventTypes = [
      'run.started', 'plan.created', 'step.started', 'step.completed',
      'step.failed', 'tool.called', 'tool.result', 'review.completed',
      'approval.requested', 'approval.resolved', 'run.completed', 'run.failed',
      'llm.streaming',
    ];

    for (const type of eventTypes) {
      es.addEventListener(type, (e) => {
        try {
          const parsed = JSON.parse(e.data) as AgentStreamEvent;
          setEvents((prev) => [...prev, parsed]);
        } catch {
          // Ignore parse errors
        }
      });
    }

    es.onerror = () => {
      setStatus('error');
      es.close();
      // Auto-reconnect after 3 seconds
      setTimeout(() => {
        if (eventSourceRef.current === es) {
          setStatus('connecting');
        }
      }, 3000);
    };

    return () => {
      es.close();
      eventSourceRef.current = null;
      setStatus('disconnected');
    };
  }, [runId]);

  return {
    events,
    status,
    latestEvent: events.length > 0 ? events[events.length - 1]! : null,
    clearEvents,
  };
}

/**
 * Hook for subscribing to all agent activity for a tenant (dashboard feed).
 */
export function useTenantStream(): UseAgentStreamResult {
  const [events, setEvents] = useState<AgentStreamEvent[]>([]);
  const [status, setStatus] = useState<UseAgentStreamResult['status']>('disconnected');

  const clearEvents = useCallback(() => setEvents([]), []);

  useEffect(() => {
    setStatus('connecting');

    const es = new EventSource('/api/agent/stream');

    es.addEventListener('connected', () => {
      setStatus('connected');
    });

    es.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data) as AgentStreamEvent;
        setEvents((prev) => {
          const next = [...prev, parsed];
          // Keep last 100 events to prevent memory bloat
          return next.length > 100 ? next.slice(-100) : next;
        });
      } catch {
        // Ignore
      }
    };

    es.onerror = () => {
      setStatus('error');
      es.close();
    };

    return () => {
      es.close();
      setStatus('disconnected');
    };
  }, []);

  return {
    events,
    status,
    latestEvent: events.length > 0 ? events[events.length - 1]! : null,
    clearEvents,
  };
}
