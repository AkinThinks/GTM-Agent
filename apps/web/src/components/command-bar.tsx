'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, Loader2, ChevronUp, ChevronDown, AlertCircle } from 'lucide-react';
import { sendMessage, type OpenClawStatus } from '@/lib/openclaw-client';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const STATUS_LABELS: Record<OpenClawStatus['status'], { label: string; color: string }> = {
  idle: { label: 'Ready', color: 'bg-emerald-500' },
  working: { label: 'Working', color: 'bg-blue-500 animate-pulse' },
  needs_approval: { label: 'Needs Approval', color: 'bg-amber-500 animate-pulse' },
  blocked: { label: 'Blocked', color: 'bg-red-500' },
  error: { label: 'Error', color: 'bg-red-500' },
};

export function CommandBar() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agentStatus, setAgentStatus] = useState<OpenClawStatus['status']>('idle');
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (isExpanded) scrollToBottom();
  }, [messages, isExpanded, scrollToBottom]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setIsExpanded(true);
    setAgentStatus('working');

    try {
      const response = await sendMessage('main', text);

      if (response.response) {
        const agentMessage: Message = {
          id: response.messageId ?? crypto.randomUUID(),
          role: 'assistant',
          content: response.response,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, agentMessage]);
      }

      setAgentStatus(response.status?.status ?? 'idle');
    } catch {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Unable to reach the agent. Make sure OpenClaw gateway is running.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      setAgentStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  const statusInfo = STATUS_LABELS[agentStatus];

  return (
    <div className="fixed bottom-0 left-0 right-0 md:left-64 z-40">
      {/* Expanded message area */}
      {isExpanded && messages.length > 0 && (
        <div className="border-t border-[var(--card-border)] bg-[var(--background)]/95 backdrop-blur-xl">
          <div className="max-w-4xl mx-auto px-4">
            <button
              onClick={() => setIsExpanded(false)}
              className="flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] py-2 cursor-pointer transition-colors"
            >
              <ChevronDown size={14} />
              Collapse
            </button>
            <div className="max-h-64 overflow-y-auto space-y-3 pb-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-6 h-6 rounded-full bg-[var(--primary)]/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot size={14} className="text-[var(--primary)]" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                      msg.role === 'user'
                        ? 'bg-[var(--primary)] text-white'
                        : 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--foreground)]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-3 justify-start">
                  <div className="w-6 h-6 rounded-full bg-[var(--primary)]/20 flex items-center justify-center shrink-0">
                    <Bot size={14} className="text-[var(--primary)]" />
                  </div>
                  <div className="bg-[var(--card)] border border-[var(--card-border)] rounded-lg px-3 py-2">
                    <Loader2 size={14} className="animate-spin text-[var(--muted)]" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>
      )}

      {/* Input bar */}
      <div className="border-t border-[var(--card-border)] bg-[var(--background)]/95 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            {/* Agent status indicator */}
            <div className="flex items-center gap-2 shrink-0">
              <span className={`w-2 h-2 rounded-full ${statusInfo.color}`} />
              <span className="text-xs text-[var(--muted)] hidden sm:inline">{statusInfo.label}</span>
            </div>

            {/* Input */}
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tell the agent what to do..."
                className="w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm transition-colors focus:outline-none focus:border-[var(--primary)] placeholder:text-[var(--muted)]"
                disabled={isLoading}
              />
            </div>

            {/* Expand toggle */}
            {messages.length > 0 && !isExpanded && (
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                className="p-2 text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer transition-colors"
                title="Expand conversation"
              >
                <ChevronUp size={16} />
              </button>
            )}

            {/* Send button */}
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2.5 rounded-lg bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all"
              title="Send message"
            >
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
