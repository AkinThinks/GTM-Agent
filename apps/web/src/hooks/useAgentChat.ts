'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { OpenClawMessage, OpenClawStatus } from '@/lib/openclaw-client';
import {
  connectWebSocket,
  sendWebSocketMessage,
  sendMessage as httpSendMessage,
  streamMessages,
  getAgentStatus,
} from '@/lib/openclaw-client';

interface UseAgentChatOptions {
  agentId: string;
  sessionId?: string;
  /** If true, prefer WebSocket. Defaults to true. */
  preferWebSocket?: boolean;
}

interface UseAgentChatReturn {
  messages: OpenClawMessage[];
  isConnected: boolean;
  isAgentTyping: boolean;
  agentStatus: OpenClawStatus | null;
  error: string | null;
  sendMessage: (text: string) => void;
  reconnect: () => void;
  disconnect: () => void;
  clearMessages: () => void;
}

export function useAgentChat({
  agentId,
  sessionId,
  preferWebSocket = true,
}: UseAgentChatOptions): UseAgentChatReturn {
  const [messages, setMessages] = useState<OpenClawMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isAgentTyping, setIsAgentTyping] = useState(false);
  const [agentStatus, setAgentStatus] = useState<OpenClawStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [useWebSocket, setUseWebSocket] = useState(preferWebSocket);

  const wsRef = useRef<{ ws: WebSocket; close: () => void } | null>(null);
  const sseCleanupRef = useRef<(() => void) | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const cleanup = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
    sseCleanupRef.current?.();
    sseCleanupRef.current = null;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const connectSSE = useCallback(() => {
    sseCleanupRef.current = streamMessages(
      agentId,
      (data) => {
        if (data.type === 'typing') {
          setIsAgentTyping(true);
        } else if (data.type === 'message' || data.type === 'response') {
          setIsAgentTyping(false);
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: data.content, timestamp: new Date().toISOString() },
          ]);
        }
      },
      () => {
        // SSE errors are not fatal — will auto-reconnect
      },
    );
    setIsConnected(true);
    setError(null);
  }, [agentId]);

  const connectWS = useCallback(() => {
    try {
      const conn = connectWebSocket(agentId, {
        onMessage: (data) => {
          if (data.type === 'typing') {
            setIsAgentTyping(true);
          } else if (data.type === 'message' || data.type === 'response') {
            setIsAgentTyping(false);
            setMessages((prev) => [
              ...prev,
              { role: 'assistant', content: data.content, timestamp: new Date().toISOString() },
            ]);
          }
        },
        onStatusChange: (status) => {
          setAgentStatus(status);
          setIsAgentTyping(status.status === 'working');
        },
        onConnect: () => {
          setIsConnected(true);
          setError(null);
          reconnectAttempts.current = 0;
        },
        onDisconnect: () => {
          setIsConnected(false);
          // Auto-reconnect with exponential backoff
          if (reconnectAttempts.current < maxReconnectAttempts) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
            reconnectAttempts.current++;
            reconnectTimeoutRef.current = setTimeout(() => {
              connectWS();
            }, delay);
          } else {
            // Fall back to SSE
            setUseWebSocket(false);
            connectSSE();
          }
        },
        onError: () => {
          // WebSocket failed — fall back to SSE
          setUseWebSocket(false);
          connectSSE();
        },
      });
      wsRef.current = conn;
    } catch {
      // WebSocket not available — fall back to SSE
      setUseWebSocket(false);
      connectSSE();
    }
  }, [agentId, connectSSE]);

  const connect = useCallback(() => {
    cleanup();
    if (useWebSocket) {
      connectWS();
    } else {
      connectSSE();
    }
  }, [useWebSocket, connectWS, connectSSE, cleanup]);

  useEffect(() => {
    connect();
    // Poll agent status periodically
    const statusInterval = setInterval(async () => {
      try {
        const status = await getAgentStatus(agentId);
        setAgentStatus(status);
      } catch {
        // Ignore status poll failures
      }
    }, 10000);

    return () => {
      cleanup();
      clearInterval(statusInterval);
    };
  }, [agentId, connect, cleanup]);

  const sendMsg = useCallback(
    (text: string) => {
      // Add user message to local state immediately
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: text, timestamp: new Date().toISOString() },
      ]);
      setIsAgentTyping(true);

      if (useWebSocket && wsRef.current?.ws.readyState === WebSocket.OPEN) {
        try {
          sendWebSocketMessage(wsRef.current.ws, text, sessionId);
        } catch {
          // Fallback to HTTP
          httpSendMessage(agentId, text, sessionId)
            .then((res) => {
              if (res.response) {
                setMessages((prev) => [
                  ...prev,
                  { role: 'assistant', content: res.response!, timestamp: new Date().toISOString() },
                ]);
              }
              setIsAgentTyping(false);
            })
            .catch((err) => {
              setError(err instanceof Error ? err.message : 'Failed to send message');
              setIsAgentTyping(false);
            });
        }
      } else {
        // HTTP + SSE mode
        httpSendMessage(agentId, text, sessionId)
          .then((res) => {
            if (res.response) {
              setMessages((prev) => [
                ...prev,
                { role: 'assistant', content: res.response!, timestamp: new Date().toISOString() },
              ]);
            }
            setIsAgentTyping(false);
          })
          .catch((err) => {
            setError(err instanceof Error ? err.message : 'Failed to send message');
            setIsAgentTyping(false);
          });
      }
    },
    [agentId, sessionId, useWebSocket],
  );

  const reconnect = useCallback(() => {
    reconnectAttempts.current = 0;
    setUseWebSocket(preferWebSocket);
    setError(null);
    connect();
  }, [connect, preferWebSocket]);

  const disconnect = useCallback(() => {
    cleanup();
    setIsConnected(false);
  }, [cleanup]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isConnected,
    isAgentTyping,
    agentStatus,
    error,
    sendMessage: sendMsg,
    reconnect,
    disconnect,
    clearMessages,
  };
}
