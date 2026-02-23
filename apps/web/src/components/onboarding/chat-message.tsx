'use client';

import { Bot, User } from 'lucide-react';

interface ChatMessageProps {
  role: 'agent' | 'user';
  children: React.ReactNode;
}

export function ChatMessage({ role, children }: ChatMessageProps) {
  const isAgent = role === 'agent';

  return (
    <div className={`flex gap-3 ${isAgent ? 'justify-start' : 'justify-end'}`}>
      {isAgent && (
        <div className="w-8 h-8 rounded-full bg-[var(--primary)]/20 flex items-center justify-center shrink-0 mt-0.5">
          <Bot size={16} className="text-[var(--primary)]" />
        </div>
      )}
      <div
        className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
          isAgent
            ? 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--foreground)]'
            : 'bg-[var(--primary)] text-white'
        }`}
      >
        {children}
      </div>
      {!isAgent && (
        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
          <User size={16} className="text-[var(--muted)]" />
        </div>
      )}
    </div>
  );
}
