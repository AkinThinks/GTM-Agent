'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Send } from 'lucide-react';

interface ChatMessageData {
  id: string;
  role: 'agent' | 'user';
  content: string;
  timestamp: Date;
}

interface OnboardingChatProps {
  sessionId: string;
}

export function OnboardingChat({ sessionId }: OnboardingChatProps) {
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [input, setInput] = useState('');
  const [isWaiting, setIsWaiting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isWarmingUp, setIsWarmingUp] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cleanupStreamRef = useRef<(() => void) | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }, []);

  // Connect to OpenClaw gateway stream
  const connectToStream = useCallback(async () => {
    try {
      const { streamMessages } = await import('@/lib/openclaw-client');

      const cleanup = streamMessages(
        'main',
        (data) => {
          if (data.type === 'message') {
            setIsConnected(true);
            setIsWarmingUp(false);
            setIsWaiting(false);

            setMessages((prev) => [
              ...prev,
              {
                id: `agent-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                role: 'agent',
                content: data.content,
                timestamp: new Date(),
              },
            ]);
            scrollToBottom();
          }
        },
        () => {
          // On error — agent may be warming up, retry
          setIsConnected(false);
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            connectToStream();
          }, 3000);
        },
      );

      cleanupStreamRef.current = cleanup;
      setIsConnected(true);
      setIsWarmingUp(false);
    } catch {
      // Connection failed, retry
      setIsConnected(false);
      setIsWarmingUp(true);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(() => {
        connectToStream();
      }, 3000);
    }
  }, [scrollToBottom]);

  useEffect(() => {
    connectToStream();

    return () => {
      cleanupStreamRef.current?.();
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, [connectToStream]);

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || isWaiting) return;

    // Add user message
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      },
    ]);
    setInput('');
    setIsWaiting(true);
    scrollToBottom();

    try {
      const { sendMessage } = await import('@/lib/openclaw-client');
      await sendMessage('main', trimmed, sessionId);
    } catch {
      setIsWaiting(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `agent-error-${Date.now()}`,
          role: 'agent',
          content: 'Sorry, I had trouble processing that. Could you try again?',
          timestamp: new Date(),
        },
      ]);
      scrollToBottom();
    }
  }, [input, isWaiting, sessionId, scrollToBottom]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Warming up banner */}
      {isWarmingUp && (
        <div className="flex items-center justify-center gap-3 py-4 px-6 mb-4 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
          <div className="flex gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse" />
            <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse [animation-delay:0.2s]" />
            <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse [animation-delay:0.4s]" />
          </div>
          <span className="text-sm text-[var(--muted)]">Your agent is warming up...</span>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'agent' ? 'justify-start' : 'justify-end'}`}
          >
            {msg.role === 'agent' && (
              <div className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">SP</span>
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'agent'
                  ? 'bg-white/[0.06] text-[var(--foreground)]'
                  : 'bg-[var(--primary)]/20 text-[var(--foreground)]'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isWaiting && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-white text-xs font-bold">SP</span>
            </div>
            <div className="bg-white/[0.06] rounded-2xl px-4 py-3 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--muted)] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--muted)] animate-bounce [animation-delay:0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--muted)] animate-bounce [animation-delay:0.3s]" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 pt-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-3 bg-white/[0.04] rounded-xl px-4 py-2 border border-white/[0.08] focus-within:border-[var(--primary)]/50 transition-colors">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isWaiting ? 'Waiting for response...' : 'Type your message...'}
            disabled={isWaiting || isWarmingUp}
            className="flex-1 bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isWaiting || isWarmingUp}
            className="p-2 rounded-lg text-[var(--primary)] hover:bg-[var(--primary)]/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
