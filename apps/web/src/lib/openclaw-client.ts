/**
 * HTTP client for communicating with the OpenClaw gateway.
 * Used by the Command Bar to send messages and receive agent responses.
 *
 * All HTTP requests are proxied through /api/openclaw/ to avoid CORS issues.
 * WebSocket connections go directly to the gateway (same-origin policy doesn't apply).
 */

const OPENCLAW_GATEWAY = process.env['NEXT_PUBLIC_OPENCLAW_URL'] ?? 'http://127.0.0.1:18789';

// HTTP requests go through the Next.js proxy to avoid CORS
const OPENCLAW_URL = '/api/openclaw';

export interface OpenClawMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface OpenClawStatus {
  status: 'idle' | 'working' | 'needs_approval' | 'blocked' | 'error';
  currentTask?: string;
}

export interface SendMessageResponse {
  messageId: string;
  response?: string;
  status: OpenClawStatus;
}

/**
 * Send a natural language message to the OpenClaw agent.
 */
export async function sendMessage(
  agentId: string,
  message: string,
  sessionId?: string,
): Promise<SendMessageResponse> {
  const res = await fetch(`${OPENCLAW_URL}/agents/${agentId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sessionId }),
  });

  if (!res.ok) {
    throw new Error(`OpenClaw error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

/**
 * Get the current agent status (idle, working, needs_approval, etc.)
 */
export async function getAgentStatus(agentId: string): Promise<OpenClawStatus> {
  const res = await fetch(`${OPENCLAW_URL}/agents/${agentId}/status`);

  if (!res.ok) {
    return { status: 'idle' };
  }

  return res.json();
}

/**
 * Stream agent responses via SSE for real-time updates.
 * Returns an EventSource that emits 'message' events with partial content.
 */
export function streamMessages(
  agentId: string,
  onMessage: (data: { type: string; content: string }) => void,
  onError?: (error: Event) => void,
): () => void {
  const source = new EventSource(`${OPENCLAW_URL}/agents/${agentId}/stream`);

  source.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch {
      // Ignore parse errors from heartbeats
    }
  };

  source.onerror = (event) => {
    onError?.(event);
  };

  // Return cleanup function
  return () => source.close();
}

/**
 * Invoke a specific tool on the agent directly.
 */
export async function invokeTool(
  agentId: string,
  toolName: string,
  parameters: Record<string, unknown>,
): Promise<{ result: unknown; status: OpenClawStatus }> {
  const res = await fetch(`${OPENCLAW_URL}/agents/${agentId}/tools/${toolName}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parameters }),
  });

  if (!res.ok) {
    throw new Error(`Tool invocation failed: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

// ---------- WebSocket Support ----------

export interface WebSocketHandlers {
  onMessage: (data: { type: string; content: string; messageId?: string }) => void;
  onStatusChange?: (status: OpenClawStatus) => void;
  onError?: (error: Event | Error) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

/**
 * Connect to OpenClaw agent via WebSocket for real-time bidirectional communication.
 * Falls back gracefully — caller should catch errors and use HTTP+SSE instead.
 */
export function connectWebSocket(
  agentId: string,
  handlers: WebSocketHandlers,
): { ws: WebSocket; close: () => void } {
  const wsUrl = OPENCLAW_GATEWAY.replace(/^http/, 'ws');
  const ws = new WebSocket(`${wsUrl}/api/agents/${agentId}/ws`);

  ws.onopen = () => {
    handlers.onConnect?.();
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data as string);
      if (data.type === 'status') {
        handlers.onStatusChange?.(data as OpenClawStatus);
      } else {
        handlers.onMessage(data);
      }
    } catch {
      // Ignore parse errors from heartbeats
    }
  };

  ws.onerror = (event) => {
    handlers.onError?.(event);
  };

  ws.onclose = () => {
    handlers.onDisconnect?.();
  };

  return {
    ws,
    close: () => ws.close(),
  };
}

/**
 * Send a message through an existing WebSocket connection.
 */
export function sendWebSocketMessage(
  ws: WebSocket,
  message: string,
  sessionId?: string,
): void {
  if (ws.readyState !== WebSocket.OPEN) {
    throw new Error('WebSocket is not connected');
  }
  ws.send(JSON.stringify({ message, sessionId }));
}
