'use client';

import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type HTMLAttributes } from 'react';
import { TrendingUp, TrendingDown, CheckCircle2, XCircle, Info } from 'lucide-react';

// ─── Button ────────────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const btnBase = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/50 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]';
const btnVariants: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]',
  secondary: 'bg-[var(--card)] border border-[var(--card-border)] text-[var(--foreground)] hover:bg-[var(--card-border)]',
  ghost: 'text-[var(--foreground)] hover:bg-[var(--card)]',
  danger: 'bg-[var(--error)] text-white hover:brightness-110',
  outline: 'border border-[var(--card-border)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]',
};
const btnSizes: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs min-h-[36px]',
  md: 'px-4 py-2 text-sm min-h-[44px]',
  lg: 'px-6 py-3 text-base min-h-[48px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, children, className = '', ...props }, ref) => (
    <button
      ref={ref}
      className={`${btnBase} ${btnVariants[variant]} ${btnSizes[size]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Spinner className="mr-2" />}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

// ─── Input ─────────────────────────────────────────────────────────
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => (
    <div className="space-y-1.5">
      {label && <label className="text-sm font-medium text-[var(--muted)]">{label}</label>}
      <input
        ref={ref}
        className={`w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border text-sm transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] ${
          error ? 'border-[var(--error)]' : 'border-[var(--card-border)]'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[var(--error)]">{error}</p>}
    </div>
  ),
);
Input.displayName = 'Input';

// ─── Card ──────────────────────────────────────────────────────────
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md' | 'lg';
  hover?: boolean;
}

export function Card({ padding = 'md', hover, children, className = '', ...props }: CardProps) {
  const paddings = { sm: 'p-4', md: 'p-6', lg: 'p-8' };
  return (
    <div
      className={`rounded-xl border border-[var(--card-border)] bg-[var(--card)] shadow-sm shadow-black/10 transition-all duration-200 ${paddings[padding]} ${
        hover ? 'hover:border-[var(--primary)]/50 cursor-pointer' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

// ─── Badge ─────────────────────────────────────────────────────────
type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'default';

const badgeColors: Record<BadgeVariant, string> = {
  success: 'bg-emerald-500/10 text-emerald-400',
  warning: 'bg-amber-500/10 text-amber-400',
  error: 'bg-red-500/10 text-red-400',
  info: 'bg-blue-500/10 text-blue-400',
  default: 'bg-white/10 text-[var(--muted)]',
};

export function Badge({ variant = 'default', children, className = '' }: { variant?: BadgeVariant; children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${badgeColors[variant]} ${className}`}>
      {children}
    </span>
  );
}

// ─── StatusBadge ───────────────────────────────────────────────────
export function StatusBadge({ status }: { status: string }) {
  const variant: BadgeVariant =
    status === 'completed' || status === 'active' || status === 'connected' ? 'success'
    : status === 'failed' || status === 'cancelled' || status === 'disconnected' ? 'error'
    : status === 'running' || status === 'executing' || status === 'planning' ? 'info'
    : 'warning';
  return <Badge variant={variant}>{status}</Badge>;
}

// ─── Stat Card ─────────────────────────────────────────────────────
export function StatCard({ label, value, sub, trend }: { label: string; value: string | number; sub?: string; trend?: 'up' | 'down' }) {
  return (
    <Card padding="md">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <div className="flex items-end gap-2 mt-1">
        <p className="text-3xl font-bold tracking-tight">{value}</p>
        {trend && (
          <span className={`mb-1 ${trend === 'up' ? 'text-emerald-400' : 'text-red-400'}`}>
            {trend === 'up' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          </span>
        )}
      </div>
      {sub && <p className="text-xs text-[var(--muted)] mt-1">{sub}</p>}
    </Card>
  );
}

// ─── Skeleton ──────────────────────────────────────────────────────
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-[var(--card-border)] ${className}`} />;
}

export function SkeletonCard() {
  return (
    <Card>
      <Skeleton className="h-4 w-1/3 mb-3" />
      <Skeleton className="h-8 w-1/2 mb-2" />
      <Skeleton className="h-3 w-2/3" />
    </Card>
  );
}

// ─── Empty State ───────────────────────────────────────────────────
export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {icon && (
        <div className="w-14 h-14 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-[var(--muted)] max-w-md mb-4">{description}</p>
      {action}
    </div>
  );
}

// ─── Spinner ───────────────────────────────────────────────────────
export function Spinner({ className = '' }: { className?: string }) {
  return (
    <svg className={`animate-spin h-4 w-4 ${className}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

// ─── Tabs ──────────────────────────────────────────────────────────
export function Tabs({ tabs, activeTab, onChange }: { tabs: { id: string; label: string }[]; activeTab: string; onChange: (id: string) => void }) {
  return (
    <div className="flex gap-1 p-1 rounded-lg bg-[var(--card)] border border-[var(--card-border)]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer ${
            activeTab === tab.id ? 'bg-[var(--primary)] text-white' : 'text-[var(--muted)] hover:text-[var(--foreground)]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

// ─── Progress Bar ──────────────────────────────────────────────────
export function ProgressBar({ value, max, label, color = 'var(--primary)' }: { value: number; max: number; label?: string; color?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      {label && (
        <div className="flex justify-between text-xs mb-1">
          <span className="text-[var(--muted)]">{label}</span>
          <span className="font-medium">{value.toLocaleString()} / {max < 0 ? '\u221E' : max.toLocaleString()}</span>
        </div>
      )}
      <div className="h-2 rounded-full bg-[var(--card-border)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: max < 0 ? '5%' : `${pct}%`, background: pct > 90 ? 'var(--error)' : pct > 70 ? 'var(--warning)' : color }}
        />
      </div>
    </div>
  );
}

// ─── Modal / Dialog ────────────────────────────────────────────────
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-6 shadow-2xl animate-dialog-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-[var(--muted)] hover:text-[var(--foreground)] text-xl leading-none cursor-pointer transition-colors duration-200" aria-label="Close dialog">&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Toast ─────────────────────────────────────────────────────────
import { createContext, useContext, useState, useCallback } from 'react';

type ToastType = 'success' | 'error' | 'info';
interface Toast { id: number; type: ToastType; message: string }

const ToastContext = createContext<{ toast: (type: ToastType, message: string) => void }>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const toastIcons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={16} />,
  error: <XCircle size={16} />,
  info: <Info size={16} />,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  let nextId = 0;

  const toast = useCallback((type: ToastType, message: string) => {
    const id = ++nextId;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 space-y-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium shadow-lg border animate-slide-in ${
              t.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : t.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
            }`}
          >
            {toastIcons[t.type]}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ─── Select ────────────────────────────────────────────────────────
interface SelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}

export function Select({ label, value, onChange, options, className = '' }: SelectProps) {
  return (
    <div className="space-y-1.5">
      {label && <label className="text-sm font-medium text-[var(--muted)]">{label}</label>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-4 py-2.5 rounded-lg bg-[var(--card)] border border-[var(--card-border)] text-sm cursor-pointer transition-colors duration-200 focus:outline-none focus:border-[var(--primary)] appearance-none ${className}`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}
