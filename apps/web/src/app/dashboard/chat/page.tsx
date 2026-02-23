'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, WifiOff, AlertCircle, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { useAgentChat } from '@/hooks/useAgentChat';
import { Button, Card, EmptyState } from '@/components/ui';

const AGENT_ID = process.env.NEXT_PUBLIC_OPENCLAW_AGENT_ID ?? 'main';

function timeAgo(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-2">
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-[var(--muted)] animate-bounce"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

function ConnectionStatus({ isConnected }: { isConnected: boolean }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <div
        className={`w-2 h-2 rounded-full ${
          isConnected ? 'bg-emerald-400' : 'bg-red-400'
        }`}
      />
      <span className="text-[var(--muted)]">
        {isConnected ? 'Connected' : 'Disconnected'}
      </span>
    </div>
  );
}

export default function ChatPage() {
  const {
    messages,
    isConnected,
    isAgentTyping,
    error,
    sendMessage,
    reconnect,
    clearMessages,
  } = useAgentChat({ agentId: AGENT_ID });

  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new messages or typing indicator
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAgentTyping]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleSend() {
    const text = input.trim();
    if (!text || !isConnected) return;
    sendMessage(text);
    setInput('');
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] md:h-[calc(100vh-2rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#14B8A6] to-[#0D9488] flex items-center justify-center shadow-lg shadow-[#14B8A6]/20">
            <MessageSquare size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight">Web Chat</h2>
            <ConnectionStatus isConnected={isConnected} />
          </div>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearMessages}>
            Clear
          </Button>
        )}
      </div>

      {/* Messaging-first notice */}
      <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-lg bg-[var(--primary)]/5 border border-[var(--primary)]/20 text-sm shrink-0">
        <Smartphone size={16} className="text-[var(--primary)] shrink-0" />
        <span className="text-[var(--muted)]">
          For the best experience, message your agent on{' '}
          <Link href="/dashboard/settings" className="text-[var(--primary)] hover:underline">WhatsApp or Telegram</Link>.
          This web chat is a fallback.
        </span>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm shrink-0">
          <AlertCircle size={16} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <Button variant="ghost" size="sm" onClick={reconnect}>
            Reconnect
          </Button>
        </div>
      )}

      {/* Messages area */}
      <Card padding="sm" className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto px-2 py-4 space-y-4">
          {messages.length === 0 && !isAgentTyping ? (
            <div className="flex items-center justify-center h-full">
              <EmptyState
                icon={<MessageSquare size={24} />}
                title="Start a conversation"
                description="Chat with your SalesParrot agent here, or message it on WhatsApp/Telegram for a better experience."
              />
            </div>
          ) : (
            <>
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#14B8A6] text-white rounded-br-md'
                        : 'bg-[var(--card-border)] text-[var(--foreground)] rounded-bl-md'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    <p
                      className={`text-[10px] mt-1.5 ${
                        msg.role === 'user'
                          ? 'text-white/60'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {timeAgo(msg.timestamp)}
                    </p>
                  </div>
                </div>
              ))}

              {isAgentTyping && (
                <div className="flex justify-start">
                  <div className="bg-[var(--card-border)] rounded-2xl rounded-bl-md px-4 py-3">
                    <TypingIndicator />
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>
      </Card>

      {/* Input area */}
      <div className="mt-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isConnected
                  ? 'Message your agent...'
                  : 'Reconnect to send messages'
              }
              disabled={!isConnected}
              className="w-full px-4 py-3 rounded-xl bg-[var(--card)] border border-[var(--card-border)] text-sm transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-[var(--muted)]"
            />
          </div>
          <Button
            onClick={handleSend}
            disabled={!isConnected || !input.trim()}
            size="md"
            className="shrink-0 rounded-xl"
          >
            <Send size={18} />
          </Button>
        </div>
        {!isConnected && !error && (
          <div className="flex items-center justify-center gap-2 mt-2 text-xs text-[var(--muted)]">
            <WifiOff size={12} />
            <span>Connection lost.</span>
            <button
              onClick={reconnect}
              className="text-[var(--primary)] hover:underline cursor-pointer"
            >
              Reconnect
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
